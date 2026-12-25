import type {Page} from '@playwright/test'

// Lets the list of Ideas hold only the Ideas with these Titles, so that a test
// knows which groups are empty in the collection that all tests share.
export async function serveOnlyIdeasTitled(
  page: Page,
  titles: string[]
): Promise<void> {
  await page.route('**/api/ideas', async (route) => {
    if (route.request().method() !== 'GET') {
      await route.fallback()
      return
    }
    const response = await route.fetch()
    const ideas = (await response.json()) as {title: string}[]
    await route.fulfill({
      response,
      json: ideas.filter(({title}) => titles.includes(title))
    })
  })
}
