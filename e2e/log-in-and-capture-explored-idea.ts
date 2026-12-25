import {expect, type Page} from '@playwright/test'
import {addProblem} from './add-problem.ts'
import {captureIdea} from './capture-idea.ts'
import {linkProblem} from './link-problem.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'

export async function logInAndCaptureExploredIdea(
  page: Page,
  {title, idea, problem}: {title: string; idea: string; problem: string}
): Promise<void> {
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, idea)
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Problems', exact: true})
    .click()
  await addProblem(page, problem)
  await expect(
    page
      .getByRole('list', {name: 'Problems', exact: true})
      .getByRole('link', {name: problem, exact: true})
  ).toBeVisible()
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Ideas', exact: true})
    .click()
  await page.getByRole('link', {name: title, exact: true}).click()
  await linkProblem(page, problem)
  await page
    .getByRole('button', {name: 'Move to Explored', exact: true})
    .click()
  await expect(
    page.getByText('Current stage: Explored', {exact: true})
  ).toBeVisible()
}
