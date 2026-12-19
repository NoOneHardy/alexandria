import {execFileSync} from 'node:child_process'

interface PullRequest {
  state: string
  baseRefName: string
  mergeStateStatus: string
  title: string
  headRefOid: string
}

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

const {state, baseRefName, mergeStateStatus, title, headRefOid} =
  readPullRequest()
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
