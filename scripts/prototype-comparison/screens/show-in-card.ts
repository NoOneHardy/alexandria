import {expect, type Page} from '@playwright/test'

/** Presses "Next" on the start page until the card shows the Idea. */
export async function showInCard(page: Page, title: string): Promise<void> {
  const heading = page.getByRole('heading', {level: 1})
  await heading.locator('a').waitFor()
  const seen = new Set<string>()
  for (;;) {
    const shown = (await heading.innerText()).trim()
    if (shown === title) break
    if (seen.has(shown)) throw new Error(`The card never shows ${title}`)
    seen.add(shown)
    await page.locator('button.next, .nxt').click()
    await expect(heading).not.toHaveText(shown)
  }
  // What is focused has another outline.
  await heading.blur()
}
