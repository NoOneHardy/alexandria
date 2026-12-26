import {expect, type Page} from '@playwright/test'
import {chooseForIdea} from './choose-for-idea.ts'

/** Starts a Merge from the Idea shown and waits for its view. */
export async function openMerge(page: Page): Promise<void> {
  await chooseForIdea(page, 'Merge with other Ideas')
  await expect(
    page.getByRole('heading', {level: 1, name: 'Merge Ideas', exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {name: '1 Idea to merge', exact: true})
  ).toBeVisible()
}
