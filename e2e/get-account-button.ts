import type {Locator, Page} from '@playwright/test'

/** The button in the header that opens the Account menu, on any screen size. */
export function getAccountButton(page: Page): Locator {
  const banner = page.getByRole('banner')
  return banner.getByRole('button', {name: 'Account', exact: true}).or(
    banner.getByRole('button', {
      name: 'Other screens and account',
      exact: true
    })
  )
}
