import type {Page} from '@playwright/test'
import {getVillageCard} from '../../../e2e/get-village-card.ts'
import {getVillageTimeline} from '../../../e2e/get-village-timeline.ts'
import {selectVillageBuilding} from '../../../e2e/select-village-building.ts'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildTextPart} from './build-text-part.ts'
import {buildTimelineParts} from './build-timeline-parts.ts'
import {GROWN_BUILDING} from './grown-building.ts'
import {openGrownVillage} from './open-grown-village.ts'
import {selectPrototypeBuilding} from './select-prototype-building.ts'

const PLAY = 'Watch the Village grow'
// On this day the Idea was a Spark on both sides.
const DAYS_BACK = 31
const openPrototype = (page: Page): Promise<void> =>
  getVillageTimeline(page).waitFor()

const goBack = async (page: Page): Promise<void> => {
  await page.getByRole('slider').evaluate((slider, days) => {
    if (!(slider instanceof HTMLInputElement)) return
    slider.valueAsNumber -= days
    slider.dispatchEvent(new Event('input', {bubbles: true}))
  }, DAYS_BACK)
  await page.getByRole('button', {name: 'Back to today', exact: true}).waitFor()
}

const play = async (page: Page): Promise<void> => {
  await page.getByRole('button', {name: PLAY, exact: true}).click()
  await page.getByRole('button', {name: 'Pause', exact: true}).waitFor()
}

const buildScreen = (
  name: string,
  parts: readonly ComparedPart[],
  showState: (page: Page) => Promise<void>
): ComparedScreen => ({
  name,
  design: 'village',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openGrownVillage(page)
    await showState(page)
  },
  prototypeAddress: '#/village',
  preparePrototype: async (page) => {
    await openPrototype(page)
    await showState(page)
  },
  parts
})

/** The timeline on several days, and what the card says in the past. */
export const villageTimelineScreens: readonly ComparedScreen[] = [
  buildScreen('village-timeline-past', buildTimelineParts('past'), goBack),
  buildScreen('village-timeline-playing', buildTimelineParts('playing'), play),
  {
    name: 'village-card-past',
    design: 'village',
    appAddress: () => '/ideas',
    prepareApp: async (page) => {
      await openGrownVillage(page)
      await selectVillageBuilding(page, GROWN_BUILDING)
      await goBack(page)
    },
    prototypeAddress: '#/village',
    preparePrototype: async (page) => {
      await openPrototype(page)
      await selectPrototypeBuilding(page, GROWN_BUILDING)
      await goBack(page)
    },
    parts: [
      {
        name: 'Card',
        ...findOnBothSides((page) =>
          getVillageCard(page, GROWN_BUILDING.title)
        ),
        below: 'window'
      },
      {
        name: 'Stage then',
        ...findOnBothSides((page) =>
          page.getByText('Spark then', {exact: true})
        ),
        alongside: 'Card'
      },
      {
        name: 'Problem',
        ...findOnBothSides((page) =>
          getVillageCard(page, GROWN_BUILDING.title).getByRole('link', {
            name: 'Thirsty plants',
            exact: true
          })
        ),
        alongside: 'Card'
      },
      buildTextPart('Stage then and today', 'Spark then, Explored today', {
        alongside: 'Card'
      })
    ]
  }
]
