import {expect, type Locator, type Page} from '@playwright/test'
import {getVillageCard} from './get-village-card.ts'
import {hoverVillageBuilding} from './hover-village-building.ts'

/** Presses the Building of an Idea and returns the card that names the Idea. */
export async function selectVillageBuilding(
  page: Page,
  {ideaId, title}: {ideaId: string; title: string}
): Promise<Locator> {
  const building = await hoverVillageBuilding(page, ideaId)
  await page.mouse.click(building.x, building.y)
  const card = getVillageCard(page, title)
  await expect(card).toBeVisible()
  return card
}
