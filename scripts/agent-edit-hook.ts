import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, relative, resolve } from 'node:path'

const repoRoot = resolve(import.meta.dirname, '..')
const blockingFeedback = 2

function editedFilePath(hookInput: unknown): string | undefined {
  if (
    typeof hookInput !== 'object' ||
    hookInput === null ||
    !('tool_input' in hookInput)
  ) {
    return undefined
  }
  const toolInput = hookInput.tool_input
  if (
    typeof toolInput !== 'object' ||
    toolInput === null ||
    !('file_path' in toolInput) ||
    typeof toolInput.file_path !== 'string'
  ) {
    return undefined
  }
  return toolInput.file_path
}

function run(tool: string, args: string[]) {
  return spawnSync(resolve(repoRoot, 'node_modules/.bin', tool), args, {
    cwd: repoRoot,
    encoding: 'utf8',
  })
}

function sendBack(feedback: string): never {
  process.stderr.write(feedback)
  process.exit(blockingFeedback)
}

const filePath = editedFilePath(JSON.parse(readFileSync(0, 'utf8')))
if (filePath === undefined || !existsSync(filePath)) {
  process.exit(0)
}

const file = relative(repoRoot, resolve(filePath))
if (file.startsWith('..') || isAbsolute(file)) {
  process.exit(0)
}

const prettier = run('prettier', ['--write', '--ignore-unknown', file])
if (prettier.status !== 0) {
  sendBack(prettier.stderr)
}

const eslint = run('eslint', ['--no-warn-ignored', file])
if (eslint.status !== 0) {
  sendBack(eslint.stdout + eslint.stderr)
}
