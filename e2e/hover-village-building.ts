import {expect, type Page} from '@playwright/test'

interface VillageTestHook {
  locateVillageBuilding?: (ideaId: string) => {x: number; y: number} | null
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
  const building = await locate()
  if (building === null) throw new Error(`Building ${ideaId} is not on screen`)
  await page.mouse.move(building.x, building.y)
  return building
}
