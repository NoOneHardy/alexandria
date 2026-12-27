import {buildVillageBuilding} from '../../../e2e/build-village-building.ts'
import {hoverVillageBuilding} from '../../../e2e/hover-village-building.ts'
import {serveVillage} from '../../../e2e/serve-village.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import type {Measure} from '../measure.ts'
import {buildIdeaWithPast} from './build-idea-with-past.ts'

interface PrototypeTestHook {
  __at: (ideaId: string) => {x: number; y: number}
}

const BUILDING = buildVillageBuilding()
// No other Building stands in front of it, and its Idea needs nothing, which
// would take a second line.
const PROTOTYPE_BUILDING_ID = 'photobox'
// It stands beside the pointer, and the names are of different lengths.
const SET_BY_THE_BUILDING: readonly Measure[] = [
  'distance from the left',
  'space above',
  'width'
]

export const villageHoveredBuildingScreen: ComparedScreen = {
  name: 'village-hovered-building',
  design: 'village',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await serveVillage(page, {buildings: [BUILDING]}, [
      buildIdeaWithPast(BUILDING)
    ])
    await page.goto('/village')
    await hoverVillageBuilding(page, BUILDING.ideaId)
    await page.locator('.hover-text').waitFor()
  },
  prototypeAddress: '#/village',
  preparePrototype: async (page) => {
    await page.waitForFunction(() => '__at' in window)
    const {x, y} = await page.evaluate(
      (id) => (window as unknown as PrototypeTestHook).__at(id),
      PROTOTYPE_BUILDING_ID
    )
    // Its signs would lie over the Building.
    await page.addStyleTag({content: '.vsigns { display: none }'})
    await page.mouse.move(x, y)
    await page.locator('.vtip').waitFor()
  },
  keepsPointer: true,
  parts: [
    {
      name: 'Name of a Building',
      app: '.hover-text',
      prototype: '.vtip',
      below: 'window',
      leaveOut: SET_BY_THE_BUILDING
    },
    {
      name: 'Title',
      app: '.hover-title',
      prototype: '.vtip b',
      alongside: 'Name of a Building',
      leaveOut: SET_BY_THE_BUILDING
    },
    {
      name: 'Stage and Idea Type',
      app: '.hover-text > :nth-child(2)',
      prototype: '.vtip > span',
      below: 'Title',
      leaveOut: ['distance from the left', 'width']
    }
  ]
}
