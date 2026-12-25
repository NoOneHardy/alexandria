import type {Locator, Page} from '@playwright/test'

/** The card on an Idea's page with its Building and what it needs next. */
export function getStage(page: Page): Locator {
  return page.getByRole('region', {name: 'Stage', exact: true})
}
