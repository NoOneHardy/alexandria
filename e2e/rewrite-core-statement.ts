import {expect, type Page} from '@playwright/test'
import {chooseForIdea} from './choose-for-idea.ts'
import {getMessage} from './get-message.ts'

/** Needs the detail view of the Idea to be open. */
export async function rewriteCoreStatement(
  page: Page,
  coreStatement: string
): Promise<void> {
  await chooseForIdea(page, 'Rewrite the Core Statement')
  await page
    .getByRole('textbox', {name: 'Core Statement', exact: true})
    .fill(coreStatement)
  await page.getByRole('button', {name: 'Rewrite', exact: true}).click()
  await expect(getMessage(page, 'Core Statement rewritten')).toBeVisible()
}
