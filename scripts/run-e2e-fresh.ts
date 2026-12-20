import {execFileSync} from 'node:child_process'
import {startFreshStack} from './start-fresh-stack.ts'

startFreshStack()
execFileSync('pnpm', ['run', 'e2e', ...process.argv.slice(2)], {
  stdio: 'inherit'
})
