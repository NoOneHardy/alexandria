import type {Locator, Page} from '@playwright/test'

const NAMES = {
  Small: 'Small One person or a small team could make it',
  Large: 'Large It needs more people, money or time than that'
}

export function getScaleChoice(page: Page, scale: 'Small' | 'Large'): Locator {
  return page
    .getByRole('group', {name: 'Scale', exact: true})
    .getByRole('button', {name: NAMES[scale], exact: true})
}
