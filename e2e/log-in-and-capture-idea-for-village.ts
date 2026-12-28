import type {Page} from '@playwright/test'
import {captureIdeaOverApi} from './capture-idea-over-api.ts'
import {logInOverApi} from './log-in-over-api.ts'

// Ends on the Idea's page and returns its ID, which the Village's test hook
// locates its Building by.
export async function logInAndCaptureIdeaForVillage(
  page: Page,
  title: string,
  coreStatement: string
): Promise<string> {
  await logInOverApi(page)
  const {id} = await captureIdeaOverApi(page, title, coreStatement)
  await page.goto(`/ideas/${id}`)
  return id
}
