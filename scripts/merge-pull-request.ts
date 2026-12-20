import {execFileSync} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'

interface PullRequest {
  state: string
  baseRefName: string
  mergeStateStatus: string
  title: string
  headRefOid: string
}

const UNKNOWN_STATUS_RETRIES = 12
const RETRY_DELAY_MS = 5_000

const [number = ''] = process.argv.slice(2)
if (!/^\d+$/.test(number)) {
  process.stderr.write('Usage: pnpm merge:pr <number>\n')
  process.exit(1)
}

const readPullRequest = (): PullRequest =>
  JSON.parse(
    execFileSync(
      'gh',
      [
        'pr',
        'view',
        number,
        '--json',
        'state,baseRefName,mergeStateStatus,title,headRefOid'
      ],
      {encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit']}
    )
  ) as PullRequest

// GitHub works out the merge status in the background and says UNKNOWN until then.
const readSettledPullRequest = async (): Promise<PullRequest> => {
  let pullRequest = readPullRequest()
  for (
    let retries = 0;
    pullRequest.mergeStateStatus === 'UNKNOWN' &&
    retries < UNKNOWN_STATUS_RETRIES;
    retries++
  ) {
    await wait(RETRY_DELAY_MS)
    pullRequest = readPullRequest()
  }
  return pullRequest
}

const {state, baseRefName, mergeStateStatus, title, headRefOid} =
  await readSettledPullRequest()
if (
  state !== 'OPEN' ||
  baseRefName !== 'develop' ||
  mergeStateStatus !== 'CLEAN'
) {
  process.stderr.write(
    `#${number} is not ready: state ${state}, base ${baseRefName}, merge status ${mergeStateStatus}. It must be OPEN, onto develop and CLEAN.\n`
  )
  process.exit(1)
}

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

const mergedState = readPullRequest().state
if (mergedState !== 'MERGED') {
  process.stderr.write(`GitHub reports #${number} as ${mergedState}.\n`)
  process.exit(1)
}
process.stdout.write(`Merged: ${subject}\n`)
