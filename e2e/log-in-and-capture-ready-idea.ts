import {expect, type Page} from '@playwright/test'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {chooseScale} from './choose-scale.ts'
import {saveFirstStep} from './save-first-step.ts'

export async function logInAndCaptureReadyIdea(
  page: Page,
  idea: Parameters<typeof logInAndCaptureExploredIdea>[1]
): Promise<void> {
  await logInAndCaptureExploredIdea(page, idea)
  await chooseScale(page, 'Small')
  await page.getByRole('button', {name: 'Move to Shaped', exact: true}).click()
  await expect(
    page.getByText('Current stage: Shaped', {exact: true})
  ).toBeVisible()
  await saveFirstStep(page, KETTLE_FIRST_STEP)
  await page.getByRole('button', {name: 'Move to Ready', exact: true}).click()
  await expect(
    page.getByText('Current stage: Ready', {exact: true})
  ).toBeVisible()
}
