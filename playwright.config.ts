import {defineConfig, devices} from '@playwright/test'
import {e2eOrigin} from './e2e/e2e-origin.ts'

export default defineConfig({
  testDir: './e2e',
  forbidOnly: true,
  reporter: 'list',
  use: {
    baseURL: e2eOrigin,
    trace: 'retain-on-failure'
  },
  projects: [{name: 'chromium', use: {...devices['Desktop Chrome']}}]
})
