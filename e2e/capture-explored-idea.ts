import {expect, type Page} from '@playwright/test'
import {logInThroughFake} from './log-in.ts'

// Logs in, captures a Software Idea, links a new Problem to it and moves it
// to Explored, leaving the page on the Idea's detail view.
export async function captureExploredIdea(
  page: Page,
  {idea, problem}: {idea: string; problem: string}
): Promise<void> {
  await page.goto('/login')
  await logInThroughFake(page)
  await page.getByLabel('Core Statement', {exact: true}).fill(idea)
  await page.getByRole('radio', {name: 'Software', exact: true}).check()
  await page.getByRole('button', {name: 'Capture', exact: true}).click()
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Problems', exact: true})
    .click()
  await page.getByLabel('Problem statement', {exact: true}).fill(problem)
  await page.getByRole('button', {name: 'Add Problem', exact: true}).click()
  await expect(
    page
      .getByRole('list', {name: 'Problems', exact: true})
      .getByRole('link', {name: problem, exact: true})
  ).toBeVisible()
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Ideas', exact: true})
    .click()
  await page.getByRole('link', {name: idea, exact: true}).click()
  await page
    .getByRole('combobox', {name: 'Problem to link', exact: true})
    .click()
  await page.getByRole('option', {name: problem, exact: true}).click()
  await page.getByRole('button', {name: 'Link Problem', exact: true}).click()
  await page
    .getByRole('button', {name: 'Move to Explored', exact: true})
    .click()
  await expect(
    page.getByText('Current stage: Explored', {exact: true})
  ).toBeVisible()
}
