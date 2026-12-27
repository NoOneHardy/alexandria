import type {Page} from '@playwright/test'
import type {Idea} from '../common/src/idea-schema.ts'
import type {VillagePlan} from '../common/src/village-plan-schema.ts'
import {buildVillageIdea} from './build-village-idea.ts'

// Serves this plan and the Ideas of its Buildings in place of the shared
// database's, which grow with every test and are missing before the first.
// Without a Building the Village shows its first-use message in place of the
// scene.
export async function serveVillage(
  page: Page,
  plan: Partial<VillagePlan> = {},
  ideas: Idea[] = (plan.buildings ?? []).map((building) =>
    buildVillageIdea(building)
  )
): Promise<void> {
  await page.unroute('**/api/village')
  await page.unroute('**/api/ideas')
  await page.route('**/api/ideas', (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({json: ideas})
      : route.fallback()
  )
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
