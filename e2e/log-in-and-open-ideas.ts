import type {Page} from '@playwright/test'
import {logInThroughFake} from './log-in.ts'

export async function logInAndOpenIdeas(page: Page): Promise<void> {
  await page.goto('/login?returnTo=%2Fideas')
  await logInThroughFake(page)
  // Waits for the load event too, unlike `toHaveURL`: a `page.route` set while
  // the page loads may never take effect.
  await page.waitForURL('/ideas')
}
