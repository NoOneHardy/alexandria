import {expect, type Page} from '@playwright/test'

interface LocatedBuilding {
  x: number
  y: number
  covered: boolean
}

interface VillageTestHook {
  locateVillageBuilding?: (ideaId: string) => LocatedBuilding | null
}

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
  // The tests share one Village. Once it is crowded, the Neighbourhood names lie
  // over the Buildings, where a person would zoom in.
  await page.addStyleTag({content: 'alx-village-scene .names {display: none}'})
  let building = await locate()
  // Pins keep their size, so the one of another Building moves off a small one
  // behind it once a person zooms in.
  for (let turn = 0; building?.covered === true && turn < 20; turn++) {
    await page.mouse.move(building.x, building.y)
    await page.mouse.wheel(0, -200)
    // The page scrolls in its next frame, which may take long.
    await expect.poll(locate).not.toEqual(building)
    building = await locate()
  }
  if (building === null || building.covered) {
    throw new Error(`Building ${ideaId} is not in sight`)
  }
  const {x, y} = building
  await page.mouse.move(x, y)
  return {x, y}
}
