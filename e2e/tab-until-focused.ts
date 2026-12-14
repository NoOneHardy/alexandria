import {expect, type Locator, type Page} from '@playwright/test'

const MAX_TAB_PRESSES = 60

export async function tabUntilFocused(
  page: Page,
  target: Locator,
  {backwards = false}: {backwards?: boolean} = {}
): Promise<void> {
  for (let presses = 0; presses < MAX_TAB_PRESSES; presses++) {
    if (
      await target.evaluate((element) => element === document.activeElement)
    ) {
      return
    }
    await page.keyboard.press(backwards ? 'Shift+Tab' : 'Tab')
  }
  await expect(target).toBeFocused()
}
