import type {Locator, Page} from '@playwright/test'

/** The message at the bottom of the screen that says exactly this. */
export function getMessage(page: Page, text: string): Locator {
  return page
    .getByRole('status')
    .filter({has: page.getByText(text, {exact: true})})
}
