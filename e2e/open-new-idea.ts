import {expect, type Page} from '@playwright/test'
import {captureIdeaOverApi} from './capture-idea-over-api.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInOverApi} from './log-in-over-api.ts'

export async function openNewIdea(page: Page, run: string): Promise<void> {
  const title = `${KETTLE_TITLE} ${run}`
  await logInOverApi(page)
  const {id} = await captureIdeaOverApi(
    page,
    title,
    `${KETTLE_STATEMENT} ${run}`
  )
  await page.goto(`/ideas/${id}`)
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()
}
