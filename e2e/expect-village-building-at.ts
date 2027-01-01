import {expect, type Page} from '@playwright/test'
import {waitForVillageBuilding} from './wait-for-village-building.ts'

/**
 * Expects a Building at this place, once the view has settled there. The same
 * view may put it a rounding error away from where it stood.
 */
export async function expectVillageBuildingAt(
  page: Page,
  ideaId: string,
  {x, y}: {x: number; y: number}
): Promise<void> {
  await expect
    .poll(() => waitForVillageBuilding(page, ideaId))
    .toEqual({x: expect.closeTo(x), y: expect.closeTo(y)})
}
