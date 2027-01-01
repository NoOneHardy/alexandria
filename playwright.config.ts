import {defineConfig, devices} from '@playwright/test'
import {e2eOrigin} from './e2e/e2e-origin.ts'

export default defineConfig({
  testDir: './e2e',
  forbidOnly: true,
  // Every test brings its own Ideas, so the tests of one file need no order.
  fullyParallel: true,
  // Many failures mostly share one cause, and each may take its whole timeout.
  // `--max-failures=0` runs every test.
  maxFailures: 10,
  reporter: 'dot',
  // A busy machine may take long to draw the Village. Only a test that fails
  // waits for the whole time.
  timeout: 90_000,
  expect: {timeout: 15_000},
  use: {
    baseURL: e2eOrigin,
    trace: 'retain-on-failure'
  },
  projects: [
    {
      name: 'first-idea',
      testMatch: 'first-idea.setup.ts',
      use: {...devices['Desktop Chrome']}
    },
    {
      name: 'chromium',
      dependencies: ['first-idea'],
      use: {...devices['Desktop Chrome']}
    }
  ]
})
