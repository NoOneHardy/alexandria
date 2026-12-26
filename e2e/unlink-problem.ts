import type {Page} from '@playwright/test'
import {chooseFromMenu} from './choose-from-menu.ts'

/** Unlinks a Problem from the shown Idea, whose row "Problems" is open. */
export async function unlinkProblem(page: Page, title: string): Promise<void> {
  await chooseFromMenu(page, `More for ${title}`, 'Unlink from this Idea')
}
