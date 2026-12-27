import {expect, type Page} from '@playwright/test'
import {selectVillageBuilding} from './select-village-building.ts'

/** Presses the Building of an Idea and opens the Idea from its card. */
export async function openIdeaFromVillage(
  page: Page,
  {ideaId, title}: {ideaId: string; title: string}
): Promise<void> {
  const card = await selectVillageBuilding(page, {ideaId, title})
  await card.getByRole('link', {name: 'Open the Idea', exact: true}).click()
  await expect(page).toHaveURL(`/ideas/${ideaId}?from=village`)
}
