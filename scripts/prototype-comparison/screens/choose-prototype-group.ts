import type {Page} from '@playwright/test'
import {getIdeaGroup} from '../../../e2e/get-idea-group.ts'
import type {Variant} from '../variant.ts'

/** Shows a group of the list of Ideas in the prototype. */
export async function choosePrototypeGroup(
  page: Page,
  size: Variant['size'],
  group: string
): Promise<void> {
  if (size === 'desktop') {
    await getIdeaGroup(page, group).click()
    return
  }
  await page.locator('.gmenu .btn').click()
  await page.locator('.gmenu .menu button').filter({hasText: group}).click()
}
