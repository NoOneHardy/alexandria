import type {Page} from '@playwright/test'

/** Waits until what changed last is on the page: two frames later it is drawn. */
export async function waitForDrawnFrame(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve()
          })
        })
      })
  )
}
