import {healthResponseSchema} from '@alexandria/common/health-response-schema'
import {expect, test} from '@playwright/test'
import {logInThroughFake} from './log-in.ts'

test.beforeEach(async ({page}) => {
  await page.goto('/')
  await logInThroughFake(page)
  await expect(page).toHaveURL('/village')
})

test('the proxy serves the app shell and a healthy backend', async ({page}) => {
  const healthResponse = page.waitForResponse((response) =>
    response.url().endsWith('/api/health')
  )

  await page.reload()

  await expect(page).toHaveTitle('Village · Alexandria')
  await expect(
    page.getByRole('heading', {name: 'Alexandria', level: 1, exact: true})
  ).toBeVisible()

  const health = await healthResponse
  expect(health.status()).toBe(200)
  expect(healthResponseSchema.safeParse(await health.json()).success).toBe(true)
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('the shell alerts when the health check fails', async ({page}) => {
  await page.route('**/api/health', (route) => route.fulfill({status: 503}))

  await page.reload()

  await expect(page.getByRole('alert')).toHaveText('The server is unavailable.')
})

test('the shell alerts when the health response breaks the contract', async ({
  page
}) => {
  await page.route('**/api/health', (route) =>
    route.fulfill({json: {status: 'degraded'}})
  )

  await page.reload()

  await expect(page.getByRole('alert')).toHaveText('The server is unavailable.')
})
