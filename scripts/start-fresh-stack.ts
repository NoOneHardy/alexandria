import {spawn} from 'node:child_process'
import {createWriteStream, mkdirSync} from 'node:fs'

// Git and Prettier ignore `test-results/`, so the log never gets committed.
// Playwright empties the folder when it starts, so the log outlives only a
// failed start.
const LOG_DIRECTORY = 'test-results'
const LOG = `${LOG_DIRECTORY}/stack.log`

// Empties only the volume of the Compose project in `E2E_PROJECT`. The Compose
// output goes to the terminal and to `test-results/stack.log`; a failed step
// ends the process with one line that names the log.
export async function startFreshStack(): Promise<void> {
  // eslint-disable-next-line no-restricted-properties -- the scripts run outside the backend, which owns the config module
  const project = process.env['E2E_PROJECT'] ?? 'alexandria-e2e'
  mkdirSync(LOG_DIRECTORY, {recursive: true})
  const log = createWriteStream(LOG)

  const compose = (...args: string[]): Promise<void> =>
    new Promise((resolve, reject) => {
      const child = spawn(
        'docker',
        [
          'compose',
          '--project-name',
          project,
          '--file',
          'compose.yaml',
          '--file',
          'e2e/compose.yaml',
          ...args
        ],
        {stdio: ['ignore', 'pipe', 'pipe']}
      )
      child.stdout.on('data', (chunk: Buffer) => {
        process.stdout.write(chunk)
        log.write(chunk)
      })
      child.stderr.on('data', (chunk: Buffer) => {
        process.stderr.write(chunk)
        log.write(chunk)
      })
      child.on('error', (error) => {
        log.write(`${error.message}\n`)
        reject(error)
      })
      child.on('close', (code) => {
        if (code === 0) resolve()
        else reject(new Error(`exit code ${String(code)}`))
      })
    })

  for (const step of [
    ['down', '--volumes'],
    ['up', '--build', '--detach', '--wait']
  ]) {
    try {
      await compose(...step)
    } catch {
      await new Promise((resolve) => log.end(resolve))
      process.stderr.write(
        `The stack failed to start in "docker compose ${step.join(' ')}": see ${LOG}\n`
      )
      process.exit(1)
    }
  }
  log.end()
}
