import {getIdeaList} from './get-idea-list.ts'
import {expect, type Page} from '@playwright/test'
import {startDeletingShownIdea} from './start-deleting-shown-idea.ts'

export async function deleteShownIdea(page: Page): Promise<void> {
  const confirmation = await startDeletingShownIdea(page)
  await confirmation
    .getByRole('button', {name: 'Delete for good', exact: true})
    .click()
  await expect(getIdeaList(page)).toBeVisible()
}
