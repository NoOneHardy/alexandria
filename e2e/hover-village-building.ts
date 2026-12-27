import {expect, type Page} from '@playwright/test'
import {locateVillageBuilding} from './locate-village-building.ts'

export async function hoverVillageBuilding(
  page: Page,
  ideaId: string
): Promise<{x: number; y: number}> {
  const locate = () => locateVillageBuilding(page, ideaId)
  await expect.poll(locate).not.toBeNull()
  const building = await locate()
  if (building === null) throw new Error(`Building ${ideaId} is not on screen`)
  await page.mouse.move(building.x, building.y)
  return building
}
