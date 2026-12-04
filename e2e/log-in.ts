import type {Page} from '@playwright/test'

/**
 * Logs in through the fake upstream provider of the e2e stack (`.env.e2e`),
 * starting from the login page the app sent the browser to.
 */
export async function logInThroughFake(
  page: Page,
  {id = '1', name = 'Ada Lovelace'}: {id?: string; name?: string} = {},
): Promise<void> {
  await page.getByRole('link', {name: 'Log in with GitHub'}).click()
  await page.getByLabel('GitHub user ID').fill(id)
  await page.getByLabel('Display name').fill(name)
  await page.getByRole('button', {name: 'Log in'}).click()
}
