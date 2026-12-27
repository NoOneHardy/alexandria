import {buildVillageBuilding} from '../../../e2e/build-village-building.ts'
import {selectVillageBuilding} from '../../../e2e/select-village-building.ts'
import {openScreen} from '../../../e2e/open-screen.ts'
import {serveVillage} from '../../../e2e/serve-village.ts'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildIdeaWithPast} from './build-idea-with-past.ts'
import {selectPrototypeBuilding} from './select-prototype-building.ts'
import {showPrototypeState} from './show-prototype-state.ts'

const DELETED = {ideaId: 'drip', title: 'Holiday Drip'}
const STAYING = buildVillageBuilding({
  ideaId: 'staying',
  position: {x: 6, z: 0}
})

const NOTE: ComparedPart = {
  name: 'Note',
  app: 'alx-village .note',
  prototype: '.vnote',
  below: 'window'
}

/** What the Village says beside its scene. */
export const villageNoteScreens: readonly ComparedScreen[] = [
  {
    name: 'village-proposals-not-loaded',
    design: 'village',
    appAddress: () => '/ideas',
    prepareApp: async (page) => {
      await serveVillage(page, {buildings: [STAYING]}, [
        buildIdeaWithPast(STAYING)
      ])
      await page.route('**/api/proposals*', (route) => route.abort())
      await page.goto('/village')
      await page.locator('.note').waitFor()
    },
    prototypeAddress: '#/village',
    preparePrototype: async (page) => {
      await showPrototypeState(page, 'The Proposals can’t be loaded')
      await page.locator('.vnote').waitFor()
    },
    parts: [
      NOTE,
      {
        name: 'Text',
        app: '.note p',
        prototype: '.vnote span',
        alongside: 'Note'
      },
      {
        name: 'Try again',
        ...findOnBothSides((page) =>
          page.getByRole('button', {name: 'Try again', exact: true})
        ),
        alongside: 'Note'
      }
    ]
  },
  {
    name: 'village-building-gone',
    design: 'village',
    appAddress: () => '/ideas',
    prepareApp: async (page) => {
      const deleted = buildVillageBuilding(DELETED)
      await serveVillage(
        page,
        {buildings: [deleted, STAYING]},
        [deleted, STAYING].map(buildIdeaWithPast)
      )
      await page.goto('/village')
      await selectVillageBuilding(page, deleted)
      await openScreen(page, 'Problems')
      await page.waitForURL('/problems')
      await serveVillage(page, {buildings: [STAYING]}, [
        buildIdeaWithPast(STAYING)
      ])
      await openScreen(page, 'Village')
      await page.locator('.note').waitFor()
    },
    prototypeAddress: '#/village',
    preparePrototype: async (page) => {
      await selectPrototypeBuilding(page, DELETED)
      await showPrototypeState(
        page,
        'An agent deletes the Idea whose Building is selected'
      )
      await page.locator('.vnote').waitFor()
    },
    parts: [
      NOTE,
      {
        name: 'Text',
        app: '.note p',
        prototype: '.vnote span',
        alongside: 'Note'
      },
      {
        name: 'Close',
        ...findOnBothSides((page) =>
          page.getByRole('button', {name: 'Close', exact: true})
        ),
        alongside: 'Note'
      },
      {
        name: 'Icon of Close',
        ...findOnBothSides((page) =>
          page.getByRole('button', {name: 'Close', exact: true}).locator('svg')
        ),
        alongside: 'Close'
      }
    ]
  }
]
