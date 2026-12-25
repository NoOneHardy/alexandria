import type {Page} from '@playwright/test'

/** Lets every later copy fail, the way a browser refuses one. */
export async function blockCopying(page: Page): Promise<void> {
  await page.evaluate(() => {
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- Angular's clipboard still copies with it
    document.execCommand = () => false
  })
}
