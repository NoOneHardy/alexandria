import type {Page} from '@playwright/test'
import {getIdeaGroup} from './get-idea-group.ts'
import {getIdeaGroupMenu} from './get-idea-group-menu.ts'

// Shows a group of the list of Ideas, which is a menu on the phone.
export async function showIdeaGroup(page: Page, label: string): Promise<void> {
  const button = getIdeaGroup(page, label)
  const menu = getIdeaGroupMenu(page)
  await button.or(menu).waitFor()
  if (await button.isVisible()) {
    await button.click()
    return
  }
  await menu.click()
  await page
    // eslint-disable-next-line no-restricted-syntax -- the whole name, whose count changes with every test
    .getByRole('menuitemradio', {name: new RegExp(`^${label} \\d+$`)})
    .click()
}
