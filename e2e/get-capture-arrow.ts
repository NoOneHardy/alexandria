import type {Locator, Page} from '@playwright/test'

/** The arrow beside "Capture" in the header, which opens a menu. */
export function getCaptureArrow(page: Page): Locator {
  return page.getByRole('button', {
    name: 'Capture an Idea or add a Problem',
    exact: true
  })
}
