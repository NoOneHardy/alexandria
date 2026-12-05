import type {Page} from '@playwright/test'

export async function logInThroughFake(
  page: Page,
  {id = '1', name = 'Ada Lovelace'}: {id?: string; name?: string} = {},
): Promise<void> {
  await page.getByRole('link', {name: 'Log in with GitHub'}).click()
  await page.getByLabel('GitHub user ID').fill(id)
  await page.getByLabel('Display name').fill(name)
  await page.getByRole('button', {name: 'Log in'}).click()
}
