import type {Browser} from '../../shared/testing/create-browser.ts'
import {readLocation} from '../../shared/testing/read-location.ts'

export async function startWebLogin(
  browser: Browser,
  loginUrl = '/api/auth/login'
): Promise<URL> {
  return new URL(readLocation(await browser.request(loginUrl)))
}
