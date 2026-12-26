import type {Locator, Page} from '@playwright/test'

/** The open sheet, in the app or in a prototype. */
export function findSheet(page: Page): Locator {
  return page.locator('dialog, [role=dialog]')
}
