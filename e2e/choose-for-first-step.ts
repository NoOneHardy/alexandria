import type {Page} from '@playwright/test'
import {chooseFromMenu} from './choose-from-menu.ts'

/** Rewrites or clears the First Step of the shown Idea, whose row is open. */
export async function chooseForFirstStep(
  page: Page,
  entry: 'Rewrite' | 'Clear'
): Promise<void> {
  await chooseFromMenu(page, 'More for the First Step', entry)
}
