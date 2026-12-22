import {execFileSync, spawn} from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import {availableParallelism} from 'node:os'
import {dirname, join, resolve} from 'node:path'
import {copyRepository} from './copy-repository.ts'

interface Break {
  file: string
  old: string
  new: string
  specs: string[]
}

interface TestReport {
  testResults: {
    message?: string
    assertionResults: {fullName: string; status: string}[]
  }[]
}

interface SpecRun {
  outcome: 'passed' | 'failed' | 'inconclusive'
  details: string[]
}

const RUN_LIMIT_MS = 60_000
// Each lane runs a whole test runner, which takes about two cores.
const MAX_LANES = 4
const CORES_PER_LANE = 2
const MAX_ERROR_LINES = 6

const stopWith = (message: string): never => {
  process.stderr.write(`${message}\n`)
  process.exit(1)
}

const [breaksPath = '', commit] = process.argv.slice(2)
if (breaksPath === '') {
  stopWith(
    'Usage: pnpm break:rules <breaks.json> [commit], with a list such as [{"file": "common/src/a.ts", "old": "a > b", "new": "a < b", "specs": ["common/src/a.spec.ts"]}]'
  )
}
const breaks = JSON.parse(readFileSync(breaksPath, 'utf8')) as Break[]

const repoRoot = resolve(import.meta.dirname, '..')
const runGit = (...args: string[]): string =>
  execFileSync('git', args, {cwd: repoRoot, encoding: 'utf8'})

if (commit === undefined) {
  const uncommitted = runGit('status', '--porcelain')
  if (uncommitted !== '') {
    stopWith(
      `The rules are broken in copies of the last commit. Commit these changes first, or name a commit:\n${uncommitted}`
    )
  }
}
const head = runGit('rev-parse', '--verify', commit ?? 'HEAD').trim()
const files = new Set(
  runGit('ls-tree', '-r', '--name-only', head).trim().split('\n')
)

const problems = breaks.flatMap(({file, old, specs}, index) => {
  const label = `Break ${String(index + 1)} in ${file}`
  if (!files.has(file)) return [`${label}: the file doesn't exist`]
  const count = runGit('show', `${head}:${file}`).split(old).length - 1
  const [workspace] = specs[0]?.split('/') ?? []
  return [
    ...(count === 1
      ? []
      : [
          `${label}: found ${String(count)} times instead of once: ${JSON.stringify(old)}`
        ]),
    ...(specs.length === 0 ? [`${label}: names no specs`] : []),
    ...specs
      .filter((spec) => !files.has(spec))
      .map((spec) => `${label}: ${spec} doesn't exist`),
    ...(specs.every((spec) => spec.startsWith(`${workspace ?? ''}/`))
      ? []
      : [`${label}: its specs are in several workspaces`])
  ]
})
if (problems.length > 0) stopWith(`${problems.join('\n')}\nNothing was run.`)

const running = new Set<number>()

const runSpecs = (
  copy: string,
  specs: string[],
  reportPath: string
): Promise<SpecRun> => {
  const [workspace = ''] = specs[0]?.split('/') ?? []
  const paths = specs.map((spec) => spec.slice(workspace.length + 1))
  const args =
    workspace === 'frontend'
      ? [
          'ng',
          'test',
          '--watch=false',
          ...paths.flatMap((path) => ['--include', path]),
          '--reporters=json',
          `--output-file=${reportPath}`
        ]
      : [
          'vitest',
          'run',
          ...paths,
          '--reporter=json',
          `--outputFile=${reportPath}`
        ]
  rmSync(reportPath, {force: true})

  return new Promise((resolveRun, reject) => {
    // Its own process group, so that the limit also ends the runner's workers.
    const child = spawn('npx', args, {
      cwd: join(copy, workspace),
      detached: true,
      // eslint-disable-next-line no-restricted-properties -- the scripts run outside the backend, which owns the config module
      env: {...process.env, NO_COLOR: '1'},
      stdio: ['ignore', 'pipe', 'pipe']
    })
    const {pid} = child
    if (pid !== undefined) running.add(pid)
    let output = ''
    let isOverLimit = false
    child.stdout.on('data', (chunk: Buffer) => (output += chunk.toString()))
    child.stderr.on('data', (chunk: Buffer) => (output += chunk.toString()))
    const limit = setTimeout(() => {
      isOverLimit = true
      if (pid !== undefined) process.kill(-pid, 'SIGKILL')
    }, RUN_LIMIT_MS)
    child.on('error', reject)
    child.on('close', (code) => {
      clearTimeout(limit)
      if (pid !== undefined) running.delete(pid)
      if (isOverLimit) {
        resolveRun({
          outcome: 'inconclusive',
          details: [
            `still running after ${String(RUN_LIMIT_MS / 1000)} seconds`
          ]
        })
        return
      }
      const results = existsSync(reportPath)
        ? (JSON.parse(readFileSync(reportPath, 'utf8')) as TestReport)
            .testResults
        : []
      const tests = results.flatMap(({assertionResults}) => assertionResults)
      const failedTests = tests
        .filter(({status}) => status === 'failed')
        .map(({fullName}) => fullName)
      if (failedTests.length > 0) {
        resolveRun({outcome: 'failed', details: failedTests})
      } else if (code === 0 && tests.length > 0) {
        resolveRun({outcome: 'passed', details: []})
      } else {
        // No test ran, such as after a compile error.
        const messages = results.flatMap(({message}) => message ?? [])
        const lines = [...messages, output]
          .join('\n')
          .split('\n')
          .filter((line) => line.trim() !== '')
        const firstError = lines.findIndex((line) => /error/i.test(line))
        resolveRun({
          outcome: 'inconclusive',
          details: lines
            .slice(Math.max(0, firstError))
            .slice(0, MAX_ERROR_LINES)
        })
      }
    })
  })
}

// Beside the worktrees, so that pnpm links the packages instead of copying them
// into a `/tmp` that may be held in memory.
const worktrees = join(
  dirname(
    runGit('rev-parse', '--path-format=absolute', '--git-common-dir').trim()
  ),
  '.claude',
  'worktrees'
)
mkdirSync(worktrees, {recursive: true})
const directory = mkdtempSync(join(worktrees, 'break-rules-'))
process.on('exit', () => {
  rmSync(directory, {recursive: true, force: true})
})
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    for (const pid of running) process.kill(-pid, 'SIGKILL')
    process.exit(1)
  })
}

const laneCount = Math.max(
  1,
  Math.min(
    MAX_LANES,
    breaks.length,
    Math.floor(availableParallelism() / CORES_PER_LANE)
  )
)
const copies = Array.from({length: laneCount}, (_, lane) =>
  join(directory, String(lane))
)
for (const copy of copies) copyRepository(copy, head)

// Each lane takes the next task as soon as it is free.
const runInLanes = async <Task>(
  tasks: Task[],
  run: (task: Task, copy: string) => Promise<void>
): Promise<void> => {
  const queue = [...tasks]
  await Promise.all(
    copies.map(async (copy) => {
      for (let task = queue.shift(); task !== undefined; task = queue.shift()) {
        await run(task, copy)
      }
    })
  )
}

// A spec that fails on the unbroken code would make every break look caught.
const specSets = [
  ...new Map(breaks.map(({specs}) => [specs.join('\n'), specs])).values()
]
const failedSpecSets: string[] = []
await runInLanes(specSets, async (specs, copy) => {
  const {outcome, details} = await runSpecs(copy, specs, `${copy}.json`)
  if (outcome !== 'passed') {
    failedSpecSets.push(
      `${specs.join(', ')}: ${outcome}\n${details.join('\n')}`
    )
  }
})
if (failedSpecSets.length > 0) {
  stopWith(
    `These specs don't pass on the unbroken code, so no rule was broken:\n${failedSpecSets.join('\n')}`
  )
}

const LABELS = {
  passed: 'SURVIVED',
  failed: 'caught',
  inconclusive: 'INCONCLUSIVE'
}
const runs = new Map<Break, SpecRun>()
await runInLanes(breaks, async (rule, copy) => {
  const path = join(copy, rule.file)
  const content = readFileSync(path, 'utf8')
  writeFileSync(path, content.split(rule.old).join(rule.new))
  const run = await runSpecs(copy, rule.specs, `${copy}.json`)
  writeFileSync(path, content)
  runs.set(rule, run)
})

for (const [index, rule] of breaks.entries()) {
  const run = runs.get(rule)
  if (run === undefined) continue
  process.stdout.write(
    `${String(index + 1)}. ${LABELS[run.outcome]} · ${rule.file}: ${JSON.stringify(rule.old)} → ${JSON.stringify(rule.new)}\n${run.details.map((detail) => `   ${detail}\n`).join('')}`
  )
}
const countOutcome = (outcome: SpecRun['outcome']): string =>
  String([...runs.values()].filter((run) => run.outcome === outcome).length)
process.stdout.write(
  `${String(breaks.length)} breaks: ${countOutcome('failed')} caught, ${countOutcome('passed')} survived, ${countOutcome('inconclusive')} inconclusive.\n`
)
