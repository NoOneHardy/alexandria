import {execFileSync} from 'node:child_process'

// eslint-disable-next-line no-restricted-properties -- this script runs outside the backend, which owns the config module
const project = process.env['E2E_PROJECT'] ?? 'alexandria-e2e'

const compose = (...args: string[]): void => {
  execFileSync(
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
    {stdio: 'inherit'}
  )
}

compose('down', '--volumes')
compose('up', '--build', '--detach', '--wait')
execFileSync('pnpm', ['run', 'e2e', ...process.argv.slice(2)], {
  stdio: 'inherit'
})
