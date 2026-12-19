import {execFileSync} from 'node:child_process'
import {readFileSync, writeFileSync} from 'node:fs'
import {dirname, resolve} from 'node:path'

const [branch = '', base = 'origin/develop'] = process.argv.slice(2)
const match = /^[a-z]+\/((\d+)-[a-z0-9-]+)$/.exec(branch)
const directory = match?.[1]
const issue = match?.[2]
if (directory === undefined || issue === undefined) {
  process.stderr.write(
    'Usage: pnpm worktree:add <type>/<issue>-<slug> [base], such as docs/279-worktree-per-change\n'
  )
  process.exit(1)
}

const runCommand = (command: string, args: string[], cwd?: string): void => {
  execFileSync(command, args, {cwd, stdio: 'inherit'})
}

const gitDirectory = execFileSync(
  'git',
  ['rev-parse', '--path-format=absolute', '--git-common-dir'],
  {encoding: 'utf8'}
).trim()
const path = resolve(dirname(gitDirectory), '.claude', 'worktrees', directory)
const port = String(10_000 + Number(issue))

runCommand('git', ['fetch', 'origin'])
runCommand('git', ['worktree', 'add', '--no-track', '-b', branch, path, base])
runCommand('pnpm', ['install', '--frozen-lockfile'], path)

const environment = readFileSync(resolve(path, '.env.e2e'), 'utf8')
  .replace('HTTP_PORT=8080', `HTTP_PORT=${port}`)
  .replace('http://localhost:8080', `http://localhost:${port}`)
writeFileSync(
  resolve(path, '.env'),
  `${environment.trimEnd()}\nE2E_PROJECT=alexandria-e2e-${issue}\n`
)

process.stdout.write(`\n${path}\ne2e: http://localhost:${port}\n`)
