import type {Page} from '@playwright/test'

// Lets the open Proposals be only those that name this text, such as the run of
// a test: other tests leave theirs in the collection they share, and the list
// gets too long to go through with the keyboard.
export async function serveOnlyProposalsNaming(
  page: Page,
  text: string
): Promise<void> {
  await page.route('**/api/proposals?*', async (route) => {
    const response = await route.fetch()
    const proposals = (await response.json()) as object[]
    await route.fulfill({
      response,
      json: proposals.filter((proposal) =>
        JSON.stringify(proposal).includes(text)
      )
    })
  })
}
