import {expect, type Page} from '@playwright/test'
import {SHARED_ACCOUNT} from './shared-account.ts'

/** Logs in the Account the tests share, without opening a page. */
export async function logInOverApi(page: Page): Promise<void> {
  const loginPage = await page.request.get('/api/auth/login?returnTo=%2Fideas')
  const state = new URL(loginPage.url()).searchParams.get('state') ?? ''
  const callback = await page.request.get('/api/auth/callback', {
    params: {state, ...SHARED_ACCOUNT},
    maxRedirects: 0
  })
  expect(callback.headers()['location']).toBe('/ideas')
}
