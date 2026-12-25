import type {Locator, Page} from '@playwright/test'

/** "Log out" in the open Account menu. Its name also holds the Account's. */
export function getLogOutEntry(page: Page): Locator {
  return page
    .getByRole('menuitem')
    .filter({has: page.getByText('Log out', {exact: true})})
}
