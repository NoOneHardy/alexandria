import {expect, type Page} from '@playwright/test'
import {KETTLE_REPOSITORY_LINK} from './kettle-repository-link.ts'
import {logInAndCaptureReadyIdea} from './log-in-and-capture-ready-idea.ts'

export async function logInAndCaptureGraduatedIdea(
  page: Page,
  idea: Parameters<typeof logInAndCaptureReadyIdea>[1]
): Promise<void> {
  await logInAndCaptureReadyIdea(page, idea)
  await page
    .getByRole('textbox', {
      name: 'Link to where the work continues',
      exact: true
    })
    .fill(KETTLE_REPOSITORY_LINK)
  await page.getByRole('button', {name: 'Graduate', exact: true}).click()
  await expect(
    page.getByText('Current stage: Graduated today', {exact: true})
  ).toBeVisible()
}
