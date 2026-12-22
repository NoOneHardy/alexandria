import type {Page} from '@playwright/test'
import {submitLoginForm} from './submit-login-form.ts'

export async function logInThroughFake(
  page: Page,
  account: {id?: string; name?: string} = {}
): Promise<void> {
  await page
    .getByRole('link', {name: 'Log in with GitHub', exact: true})
    .click()
  await submitLoginForm(page, account)
}
