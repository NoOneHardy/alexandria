import type {Page} from '@playwright/test'
import {buildCrowdedVillage} from '../../../e2e/build-crowded-village.ts'
import {buildVillageBuilding} from '../../../e2e/build-village-building.ts'
import {getVillageSign} from '../../../e2e/get-village-sign.ts'
import {serveVillage} from '../../../e2e/serve-village.ts'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import type {Measure} from '../measure.ts'
import {buildIdeaWithPast} from './build-idea-with-past.ts'

const PROBLEM = 'Thirsty plants'
const BRICKYARD = 'Brickyard'
const HOME = {problemId: 'home', title: PROBLEM, position: {x: 0, z: 0}}
// A sign stands where its Village leaves room.
const SET_BY_THE_VILLAGE: readonly Measure[] = [
  'distance from the left',
  'space above'
]

const getPrototypeSign = (page: Page, title: string) =>
  page.locator('.sgn').filter({hasText: title})

const openVillage = async (page: Page): Promise<void> => {
  const buildings = [
    buildVillageBuilding({position: {x: 0, z: -9}}),
    buildVillageBuilding({ideaId: 'drip', homeProblemId: HOME.problemId})
  ]
  await serveVillage(
    page,
    {neighbourhoods: [HOME], buildings},
    buildings.map(buildIdeaWithPast)
  )
  await page.goto('/village')
  await getVillageSign(page, PROBLEM).waitFor()
}

const openPrototype = async (page: Page): Promise<void> => {
  await page.waitForFunction(() => '__at' in window)
  await getPrototypeSign(page, PROBLEM).waitFor({state: 'attached'})
}

const buildSignPart = (title: string): ComparedPart => ({
  name: `Sign of ${title}`,
  app: (page) => getVillageSign(page, title),
  prototype: (page) => getPrototypeSign(page, title),
  below: 'window',
  leaveOut: SET_BY_THE_VILLAGE
})

const buildNamePart = (title: string): ComparedPart => ({
  name: `Name on the sign of ${title}`,
  app: (page) => getVillageSign(page, title).locator('.name'),
  prototype: (page) => getPrototypeSign(page, title).locator('span'),
  alongside: `Sign of ${title}`,
  leaveOut: SET_BY_THE_VILLAGE
})

const buildSolidScreen = (name: string, title: string): ComparedScreen => ({
  name,
  design: 'village',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openVillage(page)
    await getVillageSign(page, title).hover()
  },
  prototypeAddress: '#/village',
  preparePrototype: async (page) => {
    await openPrototype(page)
    await getPrototypeSign(page, title).hover()
  },
  keepsPointer: true,
  parts: [buildSignPart(title), buildNamePart(title)]
})

/** The signs of a Neighbourhood and of the Brickyard. */
export const villageSignScreens: readonly ComparedScreen[] = [
  {
    name: 'village-signs',
    design: 'village',
    appAddress: () => '/ideas',
    prepareApp: openVillage,
    prototypeAddress: '#/village',
    preparePrototype: openPrototype,
    parts: [PROBLEM, BRICKYARD].flatMap((title) => [
      buildSignPart(title),
      buildNamePart(title)
    ])
  },
  {
    name: 'village-small-sign',
    design: 'village',
    appAddress: () => '/ideas',
    prepareApp: async (page) => {
      const village = buildCrowdedVillage(PROBLEM)
      await serveVillage(
        page,
        village,
        village.buildings.map(buildIdeaWithPast)
      )
      await page.goto('/village')
      await getVillageSign(page, PROBLEM).locator('svg').waitFor()
    },
    prototypeAddress: '#/village',
    preparePrototype: async (page) => {
      await openPrototype(page)
      // Which signs are small there depends on the size of the window. It places
      // them once more after its fonts have loaded.
      await getPrototypeSign(page, PROBLEM).evaluate(async (sign) => {
        await document.fonts.ready
        await new Promise((resolve) => setTimeout(resolve, 500))
        sign.classList.add('mini')
      })
    },
    parts: [
      buildSignPart(PROBLEM),
      {
        name: 'Icon of the small sign',
        app: (page) => getVillageSign(page, PROBLEM).locator('svg'),
        prototype: (page) => getPrototypeSign(page, PROBLEM).locator('svg'),
        alongside: `Sign of ${PROBLEM}`,
        leaveOut: ['distance from the left']
      }
    ]
  },
  buildSolidScreen('village-solid-sign', PROBLEM),
  buildSolidScreen('village-solid-brickyard-sign', BRICKYARD)
]
