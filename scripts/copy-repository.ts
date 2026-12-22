import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'

const repoRoot = resolve(import.meta.dirname, '..')

// Copies a commit, without the uncommitted changes.
export function copyRepository(directory: string, commit = 'HEAD'): void {
  // A clone rather than a worktree: nothing done in it reaches the branches and
  // the stash that the other sessions share.
  execFileSync('git', ['clone', '--quiet', repoRoot, directory], {
    stdio: 'inherit'
  })
  const hash = execFileSync('git', ['rev-parse', '--verify', commit], {
    cwd: repoRoot,
    encoding: 'utf8'
  }).trim()
  execFileSync('git', ['checkout', '--quiet', '--detach', hash], {
    cwd: directory,
    stdio: 'inherit'
  })
  // On another filesystem, such as a tmpfs `/tmp`, pnpm would start a store of its
  // own there and download every package again.
  const store = execFileSync('pnpm', ['store', 'path'], {
    cwd: repoRoot,
    encoding: 'utf8'
  }).trim()
  execFileSync(
    'pnpm',
    ['install', '--frozen-lockfile', '--loglevel=error', '--store-dir', store],
    {cwd: directory, stdio: 'inherit'}
  )
}
