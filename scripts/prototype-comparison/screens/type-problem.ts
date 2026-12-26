import type {Page} from '@playwright/test'

/** Fills in both parts of the form for a new Problem. */
export async function typeProblem(page: Page, title: string): Promise<void> {
  await page.getByLabel('Title', {exact: true}).fill(title)
  await page.getByLabel('Statement', {exact: true}).fill('It keeps happening.')
}
