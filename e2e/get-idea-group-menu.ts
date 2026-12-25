import type {Locator, Page} from '@playwright/test'

// The button that opens the groups of Ideas on the phone, whichever it shows.
export function getIdeaGroupMenu(page: Page): Locator {
  // eslint-disable-next-line no-restricted-syntax -- the whole name, whose group and count change
  return page.getByRole('button', {name: /^Group of Ideas: .+ \d+$/})
}
