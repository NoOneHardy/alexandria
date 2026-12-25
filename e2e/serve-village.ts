import type {Page} from '@playwright/test'
import type {VillagePlan} from '../common/src/village-plan-schema.ts'

// Serves this plan in place of the shared database's Village, which grows with
// every test and stands empty before the first. Without a Building the Village
// shows its first-use message in place of the scene.
export async function serveVillage(
  page: Page,
  plan: Partial<VillagePlan> = {}
): Promise<void> {
  await page.unroute('**/api/village')
  await page.route('**/api/village', (route) =>
    route.fulfill({
      json: {
        neighbourhoods: [],
        buildings: [],
        scenery: [],
        paths: [],
        roadStage: 'dirt',
        ...plan
      }
    })
  )
}
