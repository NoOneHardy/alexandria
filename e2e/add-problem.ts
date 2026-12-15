import type {Page} from '@playwright/test'
import {KETTLE_PROBLEM} from './kettle-problem.ts'

export async function addProblem(
  page: Page,
  title: string,
  statement = KETTLE_PROBLEM
): Promise<void> {
  const form = page.getByRole('region', {name: 'Add a Problem', exact: true})
  await form.getByLabel('Title', {exact: true}).fill(title)
  await form.getByLabel('Problem statement', {exact: true}).fill(statement)
  await form.getByRole('button', {name: 'Add Problem', exact: true}).click()
}
