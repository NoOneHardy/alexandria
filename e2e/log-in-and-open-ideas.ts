import type {Page} from '@playwright/test'
import {logInThroughFake} from './log-in.ts'

export async function logInAndOpenIdeas(page: Page): Promise<void> {
  await page.goto('/login?returnTo=%2Fideas')
  await logInThroughFake(page)
}
