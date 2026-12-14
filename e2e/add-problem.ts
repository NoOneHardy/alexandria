import type {Page} from '@playwright/test'
import {KETTLE_PROBLEM} from './kettle-problem.ts'

export async function addProblem(
  page: Page,
  title: string,
  statement = KETTLE_PROBLEM
): Promise<void> {
  await page.getByLabel('Title', {exact: true}).fill(title)
  await page.getByLabel('Problem statement', {exact: true}).fill(statement)
  await page.getByRole('button', {name: 'Add Problem', exact: true}).click()
}
