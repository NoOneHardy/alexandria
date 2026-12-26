import type {Page} from '@playwright/test'

/**
 * Opens the page again with one Idea, whose Title is as short as in the
 * prototype: a longer one wraps beside its Link on the phone.
 */
export async function serveOneShortTitle(
  page: Page,
  title: string
): Promise<void> {
  await page.route('**/api/ideas', async (route) => {
    const response = await route.fetch()
    const ideas = (await response.json()) as object[]
    await route.fulfill({
      response,
      json: ideas.slice(0, 1).map((idea) => ({...idea, title}))
    })
  })
  await page.reload()
}
