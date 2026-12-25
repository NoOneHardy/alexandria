import {execFileSync} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'

interface Check {
  // A check run has a name and a conclusion, a commit status a context and a state.
  name?: string
  context?: string
  conclusion?: string
  state?: string
  startedAt: string
}

interface PullRequest {
  state: string
  baseRefName: string
  mergeStateStatus: string
  title: string
  headRefOid: string
  statusCheckRollup: Check[]
}

const POLL_INTERVAL_MS = 10_000
const READ_ATTEMPTS = 5
// Above the 30 minutes after which CI gives up on a job.
const DEADLINE_MS = 40 * 60_000
const FAILED_RESULTS = [
  'ACTION_REQUIRED',
  'CANCELLED',
  'ERROR',
  'FAILURE',
  'STARTUP_FAILURE',
  'TIMED_OUT'
]

const [number = ''] = process.argv.slice(2)
if (!/^\d+$/.test(number)) {
  process.stderr.write('Usage: pnpm merge:pr <number>\n')
  process.exit(1)
}

const stopWith = (message: string): never => {
  process.stderr.write(`${message}\n`)
  process.exit(1)
}

// `gh` prints a hint on stderr at every call, so stderr only shows up in the
// error of a failed one.
const viewPullRequest = (): PullRequest =>
  JSON.parse(
    execFileSync(
      'gh',
      [
        'pr',
        'view',
        number,
        '--json',
        'state,baseRefName,mergeStateStatus,title,headRefOid,statusCheckRollup'
      ],
      {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}
    )
  ) as PullRequest

// GitHub answers a request now and then with a 5xx that the next one doesn't
// get, which must not end a wait that may last 40 minutes.
const readPullRequest = async (): Promise<PullRequest> => {
  for (let attempt = 1; ; attempt++) {
    try {
      return viewPullRequest()
    } catch (error) {
      // With encoding utf8, a failed call carries its stderr as a string.
      const stderr = (error as {stderr?: string}).stderr ?? ''
      if (attempt === READ_ATTEMPTS || !/HTTP 5\d\d/.test(stderr)) throw error
      process.stderr.write(`GitHub failed, trying again: ${stderr.trim()}\n`)
      await wait(POLL_INTERVAL_MS)
    }
  }
}

// The commit the pull request's branch holds on the remote. Right after a
// push GitHub goes on reporting the commit before it, with that one's checks.
const readPushedHead = (): string =>
  execFileSync('git', ['ls-remote', 'origin', `refs/pull/${number}/head`], {
    encoding: 'utf8'
  }).split('\t')[0] ?? ''

// A check that ran again on the same commit is listed once per run.
const listFailedChecks = (checks: Check[]): string[] => {
  const latest = new Map<string, Check>()
  for (const check of checks) {
    const name = check.name ?? check.context ?? 'unnamed check'
    const known = latest.get(name)
    if (known === undefined || check.startedAt > known.startedAt) {
      latest.set(name, check)
    }
  }
  return [...latest]
    .filter(([, {conclusion, state}]) =>
      FAILED_RESULTS.includes(conclusion ?? state ?? '')
    )
    .map(([name]) => name)
}

const waitUntilClean = async (): Promise<PullRequest> => {
  const deadline = Date.now() + DEADLINE_MS
  let updatedHead = ''
  let reported = ''
  while (Date.now() < deadline) {
    const pullRequest = await readPullRequest()
    const {state, baseRefName, mergeStateStatus, headRefOid} = pullRequest
    if (state !== 'OPEN' || baseRefName !== 'develop') {
      stopWith(
        `#${number} is not ready: state ${state}, base ${baseRefName}. It must be OPEN and onto develop.`
      )
    }
    if (mergeStateStatus === 'DIRTY' || mergeStateStatus === 'DRAFT') {
      stopWith(`#${number} is not ready: merge status ${mergeStateStatus}.`)
    }
    if (headRefOid !== readPushedHead()) {
      const progress = 'Waiting for GitHub to report the pushed commit.\n'
      if (progress !== reported) process.stdout.write(progress)
      reported = progress
      await wait(POLL_INTERVAL_MS)
      continue
    }
    if (mergeStateStatus === 'CLEAN') return pullRequest

    // GitHub may go on reporting the old head for a moment after the update.
    if (mergeStateStatus === 'BEHIND' && headRefOid !== updatedHead) {
      process.stdout.write(`#${number} is behind develop: updating it.\n`)
      execFileSync('gh', ['pr', 'update-branch', number, '--rebase'], {
        stdio: 'inherit'
      })
      updatedHead = headRefOid
      continue
    }
    const failed =
      headRefOid === updatedHead
        ? []
        : listFailedChecks(pullRequest.statusCheckRollup)
    if (failed.length > 0) {
      stopWith(`#${number} failed on ${headRefOid}: ${failed.join(', ')}.`)
    }
    const progress = `Waiting for ${headRefOid.slice(0, 7)}: ${mergeStateStatus}\n`
    if (progress !== reported) process.stdout.write(progress)
    reported = progress
    await wait(POLL_INTERVAL_MS)
  }
  return stopWith(`#${number} was still not ready after 40 minutes.`)
}

const {title, headRefOid} = await waitUntilClean()
const subject = `${title} (#${number})`
execFileSync(
  'gh',
  [
    'pr',
    'merge',
    number,
    '--merge',
    '--match-head-commit',
    headRefOid,
    '--subject',
    subject,
    '--body',
    ''
  ],
  {stdio: 'inherit'}
)

const mergedState = (await readPullRequest()).state
if (mergedState !== 'MERGED') {
  stopWith(`GitHub reports #${number} as ${mergedState}.`)
}
process.stdout.write(
  `Merged: ${subject}\nNext, from the main checkout: pnpm merge:cleanup ${number}\n`
)
