import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  forbidOnly: true,
  reporter: 'list',
  use: {
    baseURL: 'https://localhost',
    // Caddy serves localhost with a certificate from its own local CA.
    ignoreHTTPSErrors: true,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
