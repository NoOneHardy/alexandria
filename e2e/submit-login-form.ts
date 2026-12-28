import type {Page} from '@playwright/test'
import {SHARED_ACCOUNT} from './shared-account.ts'

// Starts on the fake provider's login form.
export async function submitLoginForm(
  page: Page,
  {
    id = SHARED_ACCOUNT.id,
    name = SHARED_ACCOUNT.name
  }: {id?: string; name?: string} = {}
): Promise<void> {
  // eslint-disable-next-line no-restricted-syntax -- the one place that fills in the login form
  await page.getByLabel('GitHub user ID', {exact: true}).fill(id)
  await page.getByLabel('Display name', {exact: true}).fill(name)
  await page.getByRole('button', {name: 'Log in', exact: true}).click()
}
