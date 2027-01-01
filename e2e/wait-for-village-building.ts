import {expect, type Page} from '@playwright/test'
import {locateVillageBuilding} from './locate-village-building.ts'

const STANDSTILL_MS = 100

/**
 * Where a Building is on the screen once it is drawn and stands still. While the
 * view moves, such as out from under a card, a press would miss it.
 */
export async function waitForVillageBuilding(
  page: Page,
  ideaId: string
): Promise<{x: number; y: number}> {
  let place = {x: 0, y: 0}
  await expect(async () => {
    const before = await locateVillageBuilding(page, ideaId)
    // eslint-disable-next-line no-restricted-syntax -- standing still shows only over time
    await page.waitForTimeout(STANDSTILL_MS)
    const after = await locateVillageBuilding(page, ideaId)
    expect(before, `Building ${ideaId} is not on screen`).not.toBeNull()
    expect(after).toEqual(before)
    if (after !== null) place = after
  }).toPass({timeout: 15_000})
  return place
}
