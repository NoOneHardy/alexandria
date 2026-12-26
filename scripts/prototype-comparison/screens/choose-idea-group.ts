import type {Page} from '@playwright/test'
import {getIdeaGroup} from '../../../e2e/get-idea-group.ts'
import {getIdeaGroupMenu} from '../../../e2e/get-idea-group-menu.ts'
import type {Variant} from '../variant.ts'

/** Shows a group of the list of Ideas in the app. */
export async function chooseIdeaGroup(
  page: Page,
  size: Variant['size'],
  group: string
): Promise<void> {
  if (size === 'desktop') {
    await getIdeaGroup(page, group).click()
    return
  }
  await getIdeaGroupMenu(page).click()
  await page.getByRole('menuitemradio', {name: group}).click()
  await page.getByRole('menuitemradio').first().waitFor({state: 'hidden'})
}
