import type {Locator, Page} from '@playwright/test'

/** The link on the Proposals page that leads to the Merge into this Title. */
export function getListedMergeProposal(page: Page, merged: string): Locator {
  return page
    .getByRole('list', {name: 'Proposals', exact: true})
    .getByRole('link')
    .filter({has: page.getByText(`Merge into “${merged}”`, {exact: true})})
}
