import {execFileSync, spawn} from 'node:child_process'
import {
  closeSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readdirSync,
  rmSync
} from 'node:fs'
import {createServer} from 'node:net'
import {dirname, join, resolve} from 'node:path'
import {copyRepository} from './copy-repository.ts'

interface Side {
  name: 'before' | 'after'
  commit: string
  copy: string
  pictures: string
  log: string
  environment: NodeJS.ProcessEnv
}

const stopWith = (message: string): never => {
  process.stderr.write(`${message}\n`)
  process.exit(1)
}

const [directory = ''] = process.argv.slice(2)
if (directory === '') {
  stopWith(
    'Usage: pnpm screenshots:compare <directory>, such as /tmp/scratchpad/screens'
  )
}
const output = resolve(directory)
if (existsSync(output)) {
  stopWith(`${output} exists already. Choose a new directory.`)
}

const repoRoot = resolve(import.meta.dirname, '..')
const runGit = (...args: string[]): string =>
  execFileSync('git', args, {cwd: repoRoot, encoding: 'utf8'}).trim()

const uncommitted = runGit('status', '--porcelain')
if (uncommitted !== '') {
  stopWith(
    `The pictures are taken of commits. Commit these changes first:\n${uncommitted}`
  )
}
// Where the branch started, so that what `develop` gained since then doesn't
// show up as a difference.
const base = runGit('merge-base', 'origin/develop', 'HEAD')
const head = runGit('rev-parse', 'HEAD')

const findFreePort = (): Promise<string> =>
  new Promise((resolvePort, reject) => {
    const server = createServer()
    server.on('error', reject)
    server.listen(0, () => {
      const address = server.address()
      server.close(() => {
        if (address === null || typeof address === 'string') {
          reject(new Error('The system gave no port.'))
        } else resolvePort(String(address.port))
      })
    })
  })

mkdirSync(output, {recursive: true})
// Beside the worktrees, so that pnpm links the packages instead of copying them
// into a `/tmp` that may be held in memory.
const worktrees = join(
  dirname(runGit('rev-parse', '--path-format=absolute', '--git-common-dir')),
  '.claude',
  'worktrees'
)
mkdirSync(worktrees, {recursive: true})
const copies = mkdtempSync(join(worktrees, 'compare-screenshots-'))

const createSide = async (
  name: Side['name'],
  commit: string
): Promise<Side> => {
  const project = `alexandria-screenshots-${String(process.pid)}-${name}`
  return {
    name,
    commit,
    copy: join(copies, name),
    pictures: join(output, name),
    log: join(output, `${name}.log`),
    environment: {
      // eslint-disable-next-line no-restricted-properties -- the scripts run outside the backend, which owns the config module
      ...process.env,
      // Without a tag of its own, one side could start the other's images.
      ALEXANDRIA_TAG: project,
      E2E_PROJECT: project,
      HTTP_PORT: await findFreePort()
    }
  }
}
const sides = [
  await createSide('before', base),
  await createSide('after', head)
]

process.on('exit', () => {
  for (const {name, copy, environment} of sides) {
    if (!existsSync(join(copy, '.env'))) continue
    try {
      execFileSync(
        'docker',
        [
          'compose',
          '--file',
          'compose.yaml',
          '--file',
          'e2e/compose.yaml',
          '--project-name',
          environment['E2E_PROJECT'] ?? '',
          'down',
          '--volumes',
          '--rmi',
          'all'
        ],
        {cwd: copy, env: environment, stdio: 'pipe'}
      )
    } catch (error) {
      process.stderr.write(
        `The stack ${environment['E2E_PROJECT'] ?? name} is still there: ${String(error)}\n`
      )
      process.exitCode = 1
    }
  }
  rmSync(copies, {recursive: true, force: true})
})

const running = new Set<number>()
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    for (const pid of running) process.kill(-pid, 'SIGTERM')
    process.exit(1)
  })
}

for (const {copy, commit} of sides) {
  copyRepository(copy, commit)
  copyFileSync(join(copy, '.env.e2e'), join(copy, '.env'))
}

const saveScreenshots = ({
  copy,
  pictures,
  log,
  environment
}: Side): Promise<boolean> =>
  new Promise((resolveRun, reject) => {
    const logFile = openSync(log, 'w')
    // Its own process group, so that a signal reaches what pnpm started.
    const child = spawn('pnpm', ['screenshots', pictures], {
      cwd: copy,
      detached: true,
      env: environment,
      stdio: ['ignore', logFile, logFile]
    })
    const {pid} = child
    if (pid !== undefined) running.add(pid)
    child.on('error', reject)
    child.on('close', (code) => {
      if (pid !== undefined) running.delete(pid)
      closeSync(logFile)
      resolveRun(code === 0)
    })
  })

const results = await Promise.all(sides.map(saveScreenshots))
const failedLogs = sides
  .filter((_, index) => results[index] !== true)
  .map(({log}) => log)
if (failedLogs.length > 0) {
  stopWith(`The screenshots failed: see ${failedLogs.join(' and ')}`)
}

const [before = [], after = []] = sides.map(({pictures}) =>
  readdirSync(pictures)
)
const pictures = [...new Set([...before, ...after])].sort()
const differences = pictures.flatMap((picture) => {
  if (!after.includes(picture)) return [`only before: ${picture}`]
  if (!before.includes(picture)) return [`only after: ${picture}`]
  const [old, current] = sides.map((side) =>
    readFileSync(join(side.pictures, picture))
  )
  return old !== undefined && current?.equals(old) === true
    ? []
    : [`differs: ${picture}`]
})
process.stdout.write(
  `${[...differences, `${String(pictures.length)} pictures of ${base.slice(0, 7)} and ${head.slice(0, 7)}, ${String(differences.length)} with a difference, in ${output}`].join('\n')}\n`
)
