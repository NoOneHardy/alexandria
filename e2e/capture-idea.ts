import type {Page} from '@playwright/test'
import type {IdeaType} from '../common/src/idea-type-schema.ts'
import {captureIdeaOverApi} from './capture-idea-over-api.ts'
import {expectCapturedIdea} from './expect-captured-idea.ts'

/** Captures an Idea and ends on the list of Ideas, which shows it. */
export async function captureIdea(
  page: Page,
  title: string,
  coreStatement: string,
  ideaType: IdeaType = 'software'
): Promise<void> {
  await captureIdeaOverApi(page, title, coreStatement, ideaType)
  await page.goto('/ideas')
  await expectCapturedIdea(page, title)
}
