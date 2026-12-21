import type {Page} from '@playwright/test'

// Starts on the fake provider's login form. Tests share the Account of id 1,
// and a login without a display name renames it while other tests run.
export async function submitLoginForm(
  page: Page,
  {id = '1', name = 'Ada Lovelace'}: {id?: string; name?: string} = {}
): Promise<void> {
  // eslint-disable-next-line no-restricted-syntax -- the one place that fills in the login form
  await page.getByLabel('GitHub user ID', {exact: true}).fill(id)
  await page.getByLabel('Display name', {exact: true}).fill(name)
  await page.getByRole('button', {name: 'Log in', exact: true}).click()
}
