import type {Page} from '@playwright/test'
import {showPrototypeState} from './show-prototype-state.ts'

/** Opens the prototype's capture form in a state from its bar. */
export async function openCaptureInPrototypeState(
  page: Page,
  state: string
): Promise<void> {
  await showPrototypeState(page, state)
  await page.evaluate(() => {
    location.hash = '#/capture'
  })
}
