import type {Page} from '@playwright/test'
import {logInOverApi} from './log-in-over-api.ts'

export async function logInAndOpenIdeas(page: Page): Promise<void> {
  await logInOverApi(page)
  await page.goto('/ideas')
}
