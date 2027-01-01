import type {Locator, Page} from '@playwright/test'

/** How long a person holds the button down. */
const PRESS_MS = 50

let isInstalled = false

/**
 * Lets every click last as long as a person's. Playwright releases the button
 * at once, so a button that moves away when it is pressed would lose a person's
 * press every time and a test's only now and then.
 */
export function holdMousePresses(page: Page): void {
  // The prototypes are shared by all pages of a worker.
  if (isInstalled) return
  isInstalled = true
  /* eslint-disable @typescript-eslint/unbound-method -- each wrapper calls the original with its own `this` */
  const locator = Object.getPrototypeOf(page.locator('html')) as Locator
  const {click: clickLocator} = locator
  locator.click = function (options) {
    return clickLocator.call(this, {delay: PRESS_MS, ...options})
  }
  const mouse = Object.getPrototypeOf(page.mouse) as Page['mouse']
  const {click: clickMouse} = mouse
  mouse.click = function (x, y, options) {
    return clickMouse.call(this, x, y, {delay: PRESS_MS, ...options})
  }
  /* eslint-enable @typescript-eslint/unbound-method */
}
