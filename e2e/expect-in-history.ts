import {expect, type Page} from '@playwright/test'
import {openHistory} from './open-history.ts'

/**
 * Looks a text up in the History of the shown Idea and closes it again. A text
 * that only the opened change shows needs the `line` of that change.
 */
export async function expectInHistory(
  page: Page,
  text: string,
  {line}: {line?: string} = {}
): Promise<void> {
  const history = await openHistory(page)
  if (line !== undefined) await history.getByText(line, {exact: true}).click()
  await expect(history.getByText(text, {exact: true})).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(history).toBeHidden()
}
