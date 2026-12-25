import {execFileSync} from 'node:child_process'
import {existsSync, readFileSync} from 'node:fs'
import {dirname, resolve} from 'node:path'

const [number = ''] = process.argv.slice(2)
if (!/^\d+$/.test(number)) {
  process.stderr.write('Usage: pnpm merge:cleanup <number>\n')
  process.exit(1)
}

const stopWith = (message: string): never => {
  process.stderr.write(`${message}\n`)
  process.exit(1)
}

const here = resolve(import.meta.dirname, '..')
const mainCheckout = dirname(
  execFileSync(
    'git',
    ['rev-parse', '--path-format=absolute', '--git-common-dir'],
    {cwd: here, encoding: 'utf8'}
  ).trim()
)

const readGit = (args: string[]): string =>
  execFileSync('git', args, {cwd: mainCheckout, encoding: 'utf8'}).trim()

const runInMainCheckout = (command: string, args: string[]): void => {
  execFileSync(command, args, {cwd: mainCheckout, stdio: 'inherit'})
}

// `gh` prints a hint on stderr at every call, so stderr only shows up in the
// error of a failed one.
const {state, headRefName: branch} = JSON.parse(
  execFileSync('gh', ['pr', 'view', number, '--json', 'state,headRefName'], {
    cwd: mainCheckout,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  })
) as {state: string; headRefName: string}
if (state !== 'MERGED') {
  stopWith(`#${number} is ${state}, not MERGED: nothing was cleaned up.`)
}

// The porcelain list names each worktree and, on a later line, its branch.
const findWorktree = (): string | undefined => {
  let path = ''
  for (const line of readGit(['worktree', 'list', '--porcelain']).split('\n')) {
    if (line.startsWith('worktree ')) path = line.slice('worktree '.length)
    if (line === `branch refs/heads/${branch}`) return path
  }
  return undefined
}

const worktree = findWorktree()
if (worktree === mainCheckout) {
  stopWith(`${branch} is checked out in the main checkout, which stays.`)
}
if (worktree !== undefined) {
  // Git refuses to remove the worktree a command runs in.
  if (worktree === here) {
    stopWith(
      `Run it from the main checkout: cd ${mainCheckout} && pnpm merge:cleanup ${number}`
    )
  }
  const environmentPath = resolve(worktree, '.env')
  const project = existsSync(environmentPath)
    ? /^E2E_PROJECT=(.+)$/m.exec(readFileSync(environmentPath, 'utf8'))?.[1]
    : undefined
  if (project !== undefined) {
    runInMainCheckout('docker', [
      'compose',
      '--project-name',
      project,
      'down',
      '--volumes'
    ])
  }
  // Without --force, so that uncommitted work stops the cleanup.
  runInMainCheckout('git', ['worktree', 'remove', worktree])
}

if (readGit(['branch', '--show-current']) === 'develop') {
  runInMainCheckout('git', ['pull', '--prune'])
} else {
  process.stdout.write('The main checkout is not on develop: only fetching.\n')
  runInMainCheckout('git', ['fetch', '--prune'])
}

// After `pnpm merge:pr` rebased the branch, the local one still holds the
// commits from before, and `-d` refuses it.
if (readGit(['branch', '--list', branch]) !== '') {
  runInMainCheckout('git', ['branch', '-D', branch])
}

process.stdout.write(
  `Cleaned up after #${number}. Close the linked issues the merge left open.\n`
)
