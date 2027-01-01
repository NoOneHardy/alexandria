import type {Page} from '@playwright/test'
import {waitForVillageBuilding} from './wait-for-village-building.ts'

/** Points at the Building of an Idea and returns where it is on the screen. */
export async function hoverVillageBuilding(
  page: Page,
  ideaId: string
): Promise<{x: number; y: number}> {
  const building = await waitForVillageBuilding(page, ideaId)
  await page.mouse.move(building.x, building.y)
  return building
}
