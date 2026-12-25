import type {Locator, Page} from '@playwright/test'

export function getScaleChoice(page: Page, scale: 'Small' | 'Large'): Locator {
  return page
    .getByRole('radiogroup', {name: 'Scale', exact: true})
    .getByRole('radio', {name: scale, exact: true})
}
