import type {Page} from '@playwright/test'
import {buildGrownVillageIdea} from '../../../e2e/build-grown-village-idea.ts'
import {getVillageTimeline} from '../../../e2e/get-village-timeline.ts'
import {serveVillage} from '../../../e2e/serve-village.ts'
import {GROWN_BUILDING} from './grown-building.ts'

/** Opens the app's Village with a timeline as long as the prototype's. */
export async function openGrownVillage(page: Page): Promise<void> {
  await serveVillage(
    page,
    {
      buildings: [GROWN_BUILDING],
      neighbourhoods: [
        {problemId: 'plants', title: 'Thirsty plants', position: {x: 0, z: 0}}
      ]
    },
    [buildGrownVillageIdea(GROWN_BUILDING, {captured: 187, explored: 10})]
  )
  await page.goto('/village')
  await getVillageTimeline(page).waitFor()
}
