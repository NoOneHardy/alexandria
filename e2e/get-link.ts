import type {Locator, Page} from '@playwright/test'

/** A Link of the shown Idea, whose row "Links" is open. */
export function getLink(
  page: Page,
  relationship: string,
  linkedTitle: string
): Locator {
  return page
    .getByRole('region', {name: 'Links', exact: true})
    .getByRole('listitem')
    .filter({has: page.getByText(relationship, {exact: true})})
    .getByRole('link', {name: linkedTitle, exact: true})
}
