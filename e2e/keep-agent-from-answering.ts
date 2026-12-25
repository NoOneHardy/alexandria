import type {Page} from '@playwright/test'

// The Agent's address answers without a page, so the browser stays where it
// is, as it does while an Agent is slow to answer.
export async function keepAgentFromAnswering(page: Page): Promise<void> {
  await page.route('**/e2e-agent-callback?**', (route) =>
    route.fulfill({status: 204})
  )
}
