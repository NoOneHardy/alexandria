import {expect, type Page} from '@playwright/test'
import {openRow} from './open-row.ts'

/** Links an existing Problem to the shown Idea. */
export async function linkProblem(page: Page, title: string): Promise<void> {
  const problems = await openRow(page, 'Problems')
  await problems
    .getByRole('button', {name: 'Link a Problem', exact: true})
    .click()
  await problems
    .getByRole('searchbox', {
      name: 'Which Problem does it address?',
      exact: true
    })
    .fill(title)
  await problems
    .getByRole('button')
    .filter({has: page.getByText(title, {exact: true})})
    .click()
  await expect(
    problems
      .getByRole('list', {name: 'Problems', exact: true})
      .getByRole('link', {name: title, exact: true})
  ).toBeVisible()
}
