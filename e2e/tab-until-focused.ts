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
  let presses = 0
  try {
    while (presses < MAX_TAB_PRESSES) {
      const focus = await element.evaluate((node) => {
        if (!node.isConnected) return 'detached'
        return node === document.activeElement ? 'focused' : 'unfocused'
      })
      if (focus === 'detached') {
        await element.dispose()
        element = await target.elementHandle()
      } else if (focus === 'focused') {
        break
      } else {
        await page.keyboard.press(backwards ? 'Shift+Tab' : 'Tab')
        presses++
      }
    }
  } finally {
    await element.dispose()
  }
  await expect(target).toBeFocused()
}
