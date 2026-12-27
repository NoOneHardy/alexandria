import {expect, type Page} from '@playwright/test'
import {KETTLE_REPOSITORY_LINK} from './kettle-repository-link.ts'
import {graduateForGood} from './graduate-for-good.ts'
import {logInAndCaptureReadyIdea} from './log-in-and-capture-ready-idea.ts'
import {startGraduating} from './start-graduating.ts'

export async function logInAndCaptureGraduatedIdea(
  page: Page,
  idea: Parameters<typeof logInAndCaptureReadyIdea>[1],
  link = KETTLE_REPOSITORY_LINK
): Promise<void> {
  await logInAndCaptureReadyIdea(page, idea)
  await startGraduating(page, link)
  await graduateForGood(page)
  await expect(
    page.getByText('Current stage: Graduated today', {exact: true})
  ).toBeVisible()
}
