import type {Page} from '@playwright/test'

/**
 * Answers a capture with an Idea that is there already: every size and mode
 * captures, and the list of Ideas is compared as well.
 */
export async function answerWithoutCapturing(
  page: Page,
  title: string
): Promise<void> {
  const response = await page.request.get('/api/ideas')
  const [idea] = (await response.json()) as object[]
  await page.route('**/api/ideas', async (route) => {
    if (route.request().method() !== 'POST') {
      await route.fallback()
      return
    }
    await route.fulfill({status: 201, json: {...idea, title}})
  })
}
