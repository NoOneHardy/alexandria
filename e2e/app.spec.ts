import {healthResponseSchema} from '@alexandria/common/health-response-schema'
import {expect} from '@playwright/test'
import {test} from './test.ts'
import {logInThroughFake} from './log-in.ts'

test.beforeEach(async ({page}) => {
  await page.goto('/')
  await logInThroughFake(page)
  await expect(page).toHaveURL('/ideas')
})

test('the proxy serves the app shell and a healthy backend', async ({page}) => {
  // Otherwise the page before could still be answered, and its answer can't be
  // read any more.
  await page.goto('about:blank')
  const healthResponse = page.waitForResponse((response) =>
    response.url().endsWith('/api/health')
  )

  await page.goto('/ideas')

  await expect(page).toHaveTitle('Ideas · Alexandria')
  await expect(
    page.getByRole('link', {name: 'Alexandria', exact: true})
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
