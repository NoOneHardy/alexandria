import {expect, type Page} from '@playwright/test'

interface VillageTestHook {
  locateVillageBuilding?: (ideaId: string) => {x: number; y: number} | null
}

// The canvas has no element per Building, so the Village's test hook says
// where on the page a point picks the Building.
export async function hoverVillageBuilding(
  page: Page,
  ideaId: string
): Promise<{x: number; y: number}> {
  const locate = () =>
    page.evaluate(
      (id) => (window as VillageTestHook).locateVillageBuilding?.(id) ?? null,
      ideaId
    )
  await expect.poll(locate).not.toBeNull()
  const building = await locate()
  if (building === null) throw new Error(`Building ${ideaId} is not on screen`)
  await page.mouse.move(building.x, building.y)
  return building
}
