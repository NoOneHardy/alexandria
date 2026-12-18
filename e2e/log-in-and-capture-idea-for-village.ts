import {expect, type Page} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {logInThroughFake} from './log-in.ts'

// Returns the Idea's ID, which the Village's test hook locates its Building by.
export async function logInAndCaptureIdeaForVillage(
  page: Page,
  title: string,
  coreStatement: string
): Promise<string> {
  await page.goto('/login')
  await logInThroughFake(page)
  await captureIdea(page, title, coreStatement)
  await page.getByRole('link', {name: title, exact: true}).click()
  await expect(page).toHaveURL(/\/ideas\/[^/]+$/)
  return new URL(page.url()).pathname.split('/').at(-1) ?? ''
}
