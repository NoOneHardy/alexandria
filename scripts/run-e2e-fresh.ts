import {spawnSync} from 'node:child_process'
import {startFreshStack} from './start-fresh-stack.ts'

await startFreshStack()
// Playwright prints its own failures, so the exit code carries the rest.
const {status} = spawnSync('pnpm', ['run', 'e2e', ...process.argv.slice(2)], {
  stdio: 'inherit'
})
process.exit(status ?? 1)
