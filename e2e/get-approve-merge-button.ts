import type {Locator, Page} from '@playwright/test'

/** The button that starts the approval of a Merge Proposal, on a page or a card. */
export function getApproveMergeButton(within: Page | Locator): Locator {
  return within.getByRole('button', {name: 'Approve Merge …', exact: true})
}
