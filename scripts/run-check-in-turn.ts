import {execFileSync, spawn, spawnSync} from 'node:child_process'
import {once} from 'node:events'
import {ftruncateSync, openSync, readFileSync, writeSync} from 'node:fs'
import {resolve} from 'node:path'

const MAX_WAIT_SECONDS = 300
const HOLDER_POLL_MS = 1_000
const FLOCK_CONFLICT_STATUS = 1

const worktree = resolve(import.meta.dirname, '..')
const gitDirectory = execFileSync(
  'git',
  ['rev-parse', '--path-format=absolute', '--git-common-dir'],
  {cwd: worktree, encoding: 'utf8'}
).trim()
const lockPath = resolve(gitDirectory, 'alexandria-check.lock')

// The lock belongs to the open file, which flock gets as descriptor 3. It
// outlasts flock, and the system frees it once every process that has the file
// open is gone, a killed one included.
const lockDescriptor = openSync(lockPath, 'a+')

const isLockTaken = (flockStatus: number | null): boolean => {
  if (flockStatus !== 0 && flockStatus !== FLOCK_CONFLICT_STATUS) {
    throw new Error(`flock failed with status ${String(flockStatus)}.`)
  }
  return flockStatus === 0
}

const readHolder = (): string => readFileSync(lockPath, 'utf8').trim()

const waitForTurn = async (): Promise<void> => {
  const {status} = spawnSync('flock', ['--nonblock', '3'], {
    stdio: ['ignore', 'inherit', 'inherit', lockDescriptor]
  })
  if (isLockTaken(status)) return

  // A check writes its worktree just after it takes the lock, so the first
  // look comes after a pause, and later ones notice when the next check starts.
  let reportedHolder = ''
  const reporting = setInterval(() => {
    const holder = readHolder()
    if (holder === '' || holder === reportedHolder) return
    reportedHolder = holder
    process.stderr.write(`Waiting for the check in ${holder} to finish.\n`)
  }, HOLDER_POLL_MS)
  const flock = spawn('flock', ['--timeout', String(MAX_WAIT_SECONDS), '3'], {
    stdio: ['ignore', 'inherit', 'inherit', lockDescriptor]
  })
  const [waitStatus] = (await once(flock, 'exit')) as [number | null]
  clearInterval(reporting)
  if (isLockTaken(waitStatus)) return

  process.stderr.write(
    `Gave up after ${String(MAX_WAIT_SECONDS / 60)} minutes: the check in ${readHolder()} is still running. Nothing was checked here. Run pnpm check again.\n`
  )
  process.exit(1)
}

const isFlockInstalled =
  spawnSync('flock', ['--version'], {stdio: 'ignore'}).error === undefined
if (isFlockInstalled) {
  await waitForTurn()
  ftruncateSync(lockDescriptor)
  writeSync(lockDescriptor, `${worktree}\n`)
} else {
  process.stderr.write(
    'flock is not installed, so this check does not wait for other worktrees.\n'
  )
}

const {status} = spawnSync(
  'pnpm',
  ['run', 'check:without-lock', ...process.argv.slice(2)],
  {stdio: ['inherit', 'inherit', 'inherit', lockDescriptor]}
)
process.exitCode = status ?? 1
