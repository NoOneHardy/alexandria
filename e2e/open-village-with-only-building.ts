import type {Page} from '@playwright/test'
import {
  type VillagePlan,
  villagePlanSchema
} from '../common/src/village-plan-schema.ts'
import {openVillageWithParkedCars} from './open-village-with-parked-cars.ts'

/**
 * Opens the Village with only the Building of this Idea, as the backend plans it
 * now. In the Village all tests share, the pins and Buildings of others may lie
 * over a small one, depending on the Plot it got.
 */
export async function openVillageWithOnlyBuilding(
  page: Page,
  ideaId: string,
  overrides: Partial<VillagePlan> = {}
): Promise<void> {
  // Read once: a handler that still reads when a test ends would fail it.
  const response = await page.request.get('/api/village')
  const plan = villagePlanSchema.parse(await response.json())
  const buildings = plan.buildings.filter(
    (building) => building.ideaId === ideaId
  )
  const json = {
    ...plan,
    buildings,
    neighbourhoods: plan.neighbourhoods.filter(({problemId}) =>
      buildings.some(({homeProblemId}) => homeProblemId === problemId)
    ),
    paths: [],
    scenery: [],
    ...overrides
  }
  await page.unroute('**/api/village')
  await page.route('**/api/village', (route) => route.fulfill({json}))
  await openVillageWithParkedCars(page)
}
