import {readFileSync, writeFileSync} from 'node:fs'

interface Edit {
  file: string
  old: string
  new: string
}

const [editsPath] = process.argv.slice(2)
if (editsPath === undefined) {
  process.stderr.write(
    'Usage: pnpm replace:text <edits.json>, a list such as [{"file": "README.md", "old": "colour", "new": "color"}]\n'
  )
  process.exit(1)
}
const edits = JSON.parse(readFileSync(editsPath, 'utf8')) as Edit[]

// Every edit is applied in memory first, so a text that isn't found leaves all
// the files as they were.
const contents = new Map<string, string>()
const problems: string[] = []
for (const [index, edit] of edits.entries()) {
  const content = contents.get(edit.file) ?? readFileSync(edit.file, 'utf8')
  const parts = content.split(edit.old)
  if (parts.length === 2) contents.set(edit.file, parts.join(edit.new))
  else {
    problems.push(
      `Edit ${String(index + 1)} in ${edit.file}: found ${String(parts.length - 1)} times instead of once: ${JSON.stringify(edit.old)}`
    )
  }
}

if (problems.length > 0) {
  process.stderr.write(`${problems.join('\n')}\nNo file was changed.\n`)
  process.exit(1)
}
for (const [file, content] of contents) writeFileSync(file, content)
process.stdout.write(`Changed ${String(contents.size)} files.\n`)
