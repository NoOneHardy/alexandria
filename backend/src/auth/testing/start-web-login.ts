import type {Browser} from '../../shared/testing/create-browser.ts'
import {location} from '../../shared/testing/location.ts'

export async function startWebLogin(
  browser: Browser,
  loginUrl = '/api/auth/login'
): Promise<URL> {
  return new URL(location(await browser.request(loginUrl)))
}
