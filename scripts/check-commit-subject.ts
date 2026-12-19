import {readFileSync} from 'node:fs'

const [messagePath = ''] = process.argv.slice(2)
const message = readFileSync(messagePath, 'utf8')
  .split('\n')
  .filter((line) => !line.startsWith('#'))
  .join('\n')
  .trim()

const exempt = /^(Merge |Revert "|fixup! |squash! |amend! |WIP\b)/
const subject = /^\p{Extended_Pictographic}\S* \S.* \(#\d+\)$/u

if (!exempt.test(message) && !subject.test(message)) {
  process.stderr.write(
    `Write the commit message as one line, "<gitmoji> <description> (#<issue>)":\n${message}\n`
  )
  process.exit(1)
}
