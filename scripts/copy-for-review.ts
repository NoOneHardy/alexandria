import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {copyRepository} from './copy-repository.ts'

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

copyRepository(path)

process.stdout.write(`\n${path}\nDelete the directory when you are done.\n`)
