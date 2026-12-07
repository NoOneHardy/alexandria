import type {Browser} from '../../shared/testing/create-browser.ts'
import {startWebLogin} from './start-web-login.ts'
import {submitFakeLogin} from './submit-fake-login.ts'

export async function logInOnTheWeb(
  browser: Browser,
  id = '1',
  name = 'Ada'
): Promise<void> {
  await submitFakeLogin(browser, await startWebLogin(browser), id, name)
}
