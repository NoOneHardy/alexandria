import {defineConfig, devices} from '@playwright/test'
import {e2eOrigin} from './e2e/e2e-origin.ts'

export default defineConfig({
  testDir: './e2e',
  forbidOnly: true,
  // Many failures mostly share one cause, and each may take its whole timeout.
  // `--max-failures=0` runs every test.
  maxFailures: 10,
  reporter: 'dot',
  use: {
    baseURL: e2eOrigin,
    trace: 'retain-on-failure'
  },
  projects: [{name: 'chromium', use: {...devices['Desktop Chrome']}}]
})
