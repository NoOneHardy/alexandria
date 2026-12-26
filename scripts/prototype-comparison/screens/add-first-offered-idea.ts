import type {Page} from '@playwright/test'

/** Adds the first Idea that is offered, on either side. */
export async function addFirstOfferedIdea(page: Page): Promise<void> {
  await page.locator(':is(.offers, .plist) button').first().click()
  await page.getByRole('button', {name: /^Merge 2 Ideas/}).waitFor()
  // The search keeps the focus, which the picture is not about.
  await page.evaluate(() => {
    window.scrollTo(0, 0)
  })
}
