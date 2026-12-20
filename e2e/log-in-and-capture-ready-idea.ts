import {expect, type Page} from '@playwright/test'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'

export async function logInAndCaptureReadyIdea(
  page: Page,
  idea: Parameters<typeof logInAndCaptureExploredIdea>[1]
): Promise<void> {
  await logInAndCaptureExploredIdea(page, idea)
  await page.getByRole('combobox', {name: 'Scale', exact: true}).click()
  await page.getByRole('option', {name: 'Small', exact: true}).click()
  await page.getByRole('button', {name: 'Set Scale', exact: true}).click()
  await page.getByRole('button', {name: 'Move to Shaped', exact: true}).click()
  await expect(
    page.getByText('Current stage: Shaped', {exact: true})
  ).toBeVisible()
  await page
    .getByRole('textbox', {name: 'First Step', exact: true})
    .fill(KETTLE_FIRST_STEP)
  await page.getByRole('button', {name: 'Save First Step', exact: true}).click()
  await page.getByRole('button', {name: 'Move to Ready', exact: true}).click()
  await expect(
    page.getByText('Current stage: Ready', {exact: true})
  ).toBeVisible()
}
