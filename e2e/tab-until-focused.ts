import {expect, type Locator, type Page} from '@playwright/test'

const MAX_TAB_PRESSES = 60

// Resolving a role locator works out accessible names across the page, slow
// enough to time out a long keyboard test when it runs before every press, so
// the target is resolved again only once it leaves the DOM.
export async function tabUntilFocused(
  page: Page,
  target: Locator,
  {backwards = false}: {backwards?: boolean} = {}
): Promise<void> {
  let element = await target.elementHandle()
  for (let presses = 0; presses < MAX_TAB_PRESSES;) {
    const focused = await element.evaluate((node) =>
      node.isConnected ? node === document.activeElement : undefined
    )
    if (focused === undefined) {
      element = await target.elementHandle()
    } else if (focused) {
      return
    } else {
      await page.keyboard.press(backwards ? 'Shift+Tab' : 'Tab')
      presses++
    }
  }
  await expect(target).toBeFocused()
}
