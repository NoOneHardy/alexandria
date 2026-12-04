import { expect, test } from '@playwright/test'

test('the proxy serves the app shell and a healthy backend', async ({
  page,
}) => {
  await page.goto('/')

  await expect(page).toHaveTitle('Alexandria')
  await expect(
    page.getByRole('heading', { name: 'Alexandria', level: 1 }),
  ).toBeVisible()

  const health = await page.request.get('/api/health')

  expect(health.status()).toBe(200)
  expect(await health.json()).toEqual({ status: 'ok' })
})
