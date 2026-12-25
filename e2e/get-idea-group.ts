import type {Locator, Page} from '@playwright/test'

// The button of one group above the list of Ideas, whatever it counts.
export function getIdeaGroup(page: Page, label: string): Locator {
  return (
    page
      .getByRole('group', {name: 'Groups of Ideas', exact: true})
      // eslint-disable-next-line no-restricted-syntax -- the whole name, whose count changes with every test
      .getByRole('button', {name: new RegExp(`^${label} \\d+$`)})
  )
}
