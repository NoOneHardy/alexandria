import { healthResponseSchema } from '@alexandria/common/health'
import { expect, test } from '@playwright/test'

test('the proxy serves the app shell and a healthy backend', async ({
  page,
}) => {
  const healthResponse = page.waitForResponse((response) =>
    response.url().endsWith('/api/health'),
  )

  await page.goto('/')

  await expect(page).toHaveTitle('Alexandria')
  await expect(
    page.getByRole('heading', { name: 'Alexandria', level: 1 }),
  ).toBeVisible()

  const health = await healthResponse
  expect(health.status()).toBe(200)
  expect(healthResponseSchema.safeParse(await health.json()).success).toBe(true)
  await expect(page.getByRole('alert')).toHaveCount(0)
})
