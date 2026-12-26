import type {Page} from '@playwright/test'
import {chooseFromMenu} from './choose-from-menu.ts'

/**
 * Chooses an entry of the menu of a Question or an Assumption, such as
 * "Reword". The row of that part has to be open.
 */
export async function chooseForEntry(
  page: Page,
  text: string,
  entry: string
): Promise<void> {
  await chooseFromMenu(page, `More for “${text}”`, entry)
}
