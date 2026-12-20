import type {Page} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {proposeCoreStatement} from './propose-core-statement.ts'

export async function logInAndOpenProposedIdea(
  page: Page,
  proposed: Parameters<typeof proposeCoreStatement>[1],
  run: string
): Promise<void> {
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  await page.getByRole('link', {name: title, exact: true}).click()
  await proposeCoreStatement(page, proposed)
}
