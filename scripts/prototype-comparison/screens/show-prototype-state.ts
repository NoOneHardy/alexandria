import type {Page} from '@playwright/test'

/** Presses a state in the prototype's bar, which the comparison hides. */
export async function showPrototypeState(
  page: Page,
  state: string
): Promise<void> {
  await page
    .locator('.proto label')
    .filter({hasText: state})
    .locator('input')
    .evaluate((radio: HTMLElement) => {
      radio.click()
    })
}
