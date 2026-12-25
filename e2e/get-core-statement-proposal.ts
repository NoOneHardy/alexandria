import type {Locator, Page} from '@playwright/test'

/** The card of the Core Statement Proposal by the E2E Agent on its Idea. */
export function getCoreStatementProposal(page: Page): Locator {
  return page.getByRole('article').filter({
    has: page.getByRole('heading', {
      name: 'E2E Agent proposes a new Core Statement',
      exact: true,
      level: 2
    })
  })
}
