import type {Page} from '@playwright/test'
import type {Idea} from '../../../common/src/idea-schema.ts'
import type {IdeaType} from '../../../common/src/idea-type-schema.ts'
import {buildRefutedVillageIdea} from '../../../e2e/build-refuted-village-idea.ts'
import {buildVillageBuilding} from '../../../e2e/build-village-building.ts'
import {buildVillageContribution} from '../../../e2e/build-village-contribution.ts'
import {buildVillageIdea} from '../../../e2e/build-village-idea.ts'
import {getVillageCard} from '../../../e2e/get-village-card.ts'
import {selectVillageBuilding} from '../../../e2e/select-village-building.ts'
import {serveVillage} from '../../../e2e/serve-village.ts'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildTextPart} from './build-text-part.ts'
import {selectPrototypeBuilding} from './select-prototype-building.ts'

interface SelectedBuilding {
  name: string
  /** What the prototype's example says. */
  ideaId: string
  title: string
  ideaType: IdeaType
  stage: string
  problem?: string
  need?: string
  idea: Partial<Idea>
  isRefuted?: boolean
  viewport?: {width: number; height: number}
}

const MOVABLE: SelectedBuilding = {
  name: 'village-card',
  ideaId: 'drip',
  title: 'Holiday Drip',
  ideaType: 'physical-product',
  stage: 'Explored',
  problem: 'Thirsty plants',
  need: 'Can move to Shaped',
  idea: {stage: 'explored', missingRequirements: []}
}

const SELECTED_BUILDINGS: readonly SelectedBuilding[] = [
  MOVABLE,
  {
    ...MOVABLE,
    name: 'village-card-low-window',
    viewport: {width: 844, height: 390}
  },
  {
    name: 'village-card-refuted',
    ideaId: 'bench',
    title: 'Bench Timer',
    ideaType: 'creative-work',
    stage: 'Explored',
    problem: 'Lost focus',
    need: 'Assumption Refuted',
    idea: {stage: 'explored', missingRequirements: ['scale']},
    isRefuted: true
  },
  {
    name: 'village-card-brickyard',
    ideaId: 'umbrella',
    title: 'Umbrella Bowl',
    ideaType: 'physical-product',
    stage: 'Spark',
    idea: {}
  }
]

/** The card of a selected Building. */
export const villageCardScreens: readonly ComparedScreen[] =
  SELECTED_BUILDINGS.map((selected) => ({
    name: selected.name,
    design: 'village',
    appAddress: () => '/ideas',
    prepareApp: async (page) => {
      await setViewport(page, selected)
      await selectInApp(page, selected)
    },
    prototypeAddress: '#/village',
    preparePrototype: async (page) => {
      await setViewport(page, selected)
      await selectPrototypeBuilding(page, selected)
    },
    parts: buildCardParts(selected)
  }))

async function setViewport(
  page: Page,
  {viewport}: SelectedBuilding
): Promise<void> {
  if (viewport !== undefined) await page.setViewportSize(viewport)
}

async function selectInApp(
  page: Page,
  {ideaId, title, ideaType, problem, idea, isRefuted}: SelectedBuilding
): Promise<void> {
  const problemId = 'home'
  const building = buildVillageBuilding({
    ideaId,
    title,
    colourKey: ideaType,
    homeProblemId: problem === undefined ? null : problemId
  })
  const buildIdea =
    isRefuted === true ? buildRefutedVillageIdea : buildVillageIdea
  const shown = buildIdea(building, idea)
  // An older change gives the Village its timeline.
  const captured = buildVillageContribution({kind: 'captured', body: title}, 30)
  await serveVillage(
    page,
    {
      buildings: [building],
      neighbourhoods:
        problem === undefined
          ? []
          : [{problemId, title: problem, position: {x: 0, z: 0}}]
    },
    [{...shown, contributions: [captured, ...shown.contributions]}]
  )
  await page.goto('/village')
  await selectVillageBuilding(page, building)
}

function buildCardParts({
  title,
  stage,
  problem,
  need
}: SelectedBuilding): ComparedPart[] {
  const getCard = (page: Page) => getVillageCard(page, title)
  const parts: ComparedPart[] = [
    {name: 'Card', ...findOnBothSides(getCard), below: 'window'},
    {
      name: 'Title',
      ...findOnBothSides((page) => getCard(page).getByRole('heading')),
      alongside: 'Card'
    },
    {
      name: 'Close',
      ...findOnBothSides((page) => getCard(page).getByRole('button')),
      alongside: 'Card'
    },
    {
      name: 'Icon of Close',
      ...findOnBothSides((page) =>
        getCard(page).getByRole('button').locator('svg')
      ),
      alongside: 'Close'
    },
    {
      name: 'Stage',
      ...findOnBothSides((page) =>
        getCard(page).getByText(stage, {exact: true})
      ),
      below: 'Title'
    },
    {
      name: 'Mark of the Idea Type',
      app: '.alx-swatch',
      prototype: '.vcard .swatch',
      alongside: 'Stage'
    },
    {
      name: 'Idea Type',
      app: 'alx-village-card .type',
      prototype: '.vfacts > :nth-child(2)',
      alongside: 'Stage'
    },
    {
      name: 'Icon of the Problem',
      app: 'alx-village-card .home svg',
      prototype: '.vhome svg',
      below: 'Idea Type'
    },
    problem === undefined
      ? {
          name: 'Brickyard',
          app: 'alx-village-card .home',
          prototype: '.vhome',
          below: 'Idea Type'
        }
      : {
          name: 'Problem',
          ...findOnBothSides((page) =>
            getCard(page).getByRole('link', {name: problem, exact: true})
          ),
          below: 'Idea Type'
        }
  ]
  if (need !== undefined) {
    parts.push(
      buildTextPart(need, need, {
        below: problem === undefined ? 'Brickyard' : 'Problem'
      }),
      {
        name: 'Pin',
        app: 'alx-village-card .pin',
        prototype: '.vcard .pin',
        alongside: need
      }
    )
  }
  parts.push({
    name: 'Open the Idea',
    ...findOnBothSides((page) =>
      getCard(page).getByRole('link', {name: 'Open the Idea', exact: true})
    ),
    below: need ?? 'Brickyard'
  })
  return parts
}
