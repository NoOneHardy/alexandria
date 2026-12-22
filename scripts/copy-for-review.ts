import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'

const [directory] = process.argv.slice(2)
if (directory === undefined) {
  process.stderr.write(
    'Usage: pnpm review:copy <directory>, such as /tmp/scratchpad/review-copy\n'
  )
  process.exit(1)
}
const path = resolve(directory)
if (existsSync(path)) {
  process.stderr.write(`${path} exists already. Choose a new directory.\n`)
  process.exit(1)
}

const repoRoot = resolve(import.meta.dirname, '..')
const runCommand = (command: string, args: string[], cwd: string): void => {
  execFileSync(command, args, {cwd, stdio: 'inherit'})
}

// A clone rather than a worktree: nothing done in it reaches the branches and
// the stash that the other sessions share.
runCommand('git', ['clone', '--quiet', repoRoot, path], repoRoot)
// On another filesystem, such as a tmpfs `/tmp`, pnpm would start a store of its
// own there and download every package again.
const store = execFileSync('pnpm', ['store', 'path'], {
  cwd: repoRoot,
  encoding: 'utf8'
}).trim()
runCommand('pnpm', ['install', '--frozen-lockfile', '--store-dir', store], path)

process.stdout.write(`\n${path}\nDelete the directory when you are done.\n`)
