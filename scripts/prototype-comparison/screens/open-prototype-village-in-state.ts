import type {Page} from '@playwright/test'
import {showPrototypeState} from './show-prototype-state.ts'

/**
 * Opens the prototype's Village once it is in the state, from another screen,
 * so that it never starts drawing its scene, which takes long.
 */
export async function openPrototypeVillageInState(
  page: Page,
  state: string
): Promise<void> {
  await showPrototypeState(page, state)
  await page.evaluate(() => {
    location.hash = '#/village'
  })
  await page.locator('main.vil').waitFor()
}
