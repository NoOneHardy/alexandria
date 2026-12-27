import type {Building} from '@alexandria/common/building-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {isMergedOriginal} from '@alexandria/common/is-merged-original'
import type {Neighbourhood} from '@alexandria/common/neighbourhood-schema'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import type {ProblemLink} from '../ideas/index.ts'
import type {DatedProblem} from '../problems/index.ts'
import {BRICKYARD_COLUMNS} from './brickyard-columns.ts'
import {chooseBuildingForm} from '@alexandria/common/choose-building-form'
import {chooseRoadStage} from '@alexandria/common/choose-road-stage'
import {chooseModelHash} from './choose-model-hash.ts'
import {deriveVariationSeed} from './derive-variation-seed.ts'
import {describeTypeAndStage} from './describe-type-and-stage.ts'
import {compareDatedTitles} from './compare-dated-titles.ts'
import {findCellNumber} from './find-cell-number.ts'
import {findFreeNumber} from './find-free-number.ts'
import {findMiddle} from './find-middle.ts'
import {findSpiralCell} from './find-spiral-cell.ts'
import {layPaths} from './lay-paths.ts'
import {listMissingRows} from './list-missing-rows.ts'
import {listNeighbourhoodPlots} from './list-neighbourhood-plots.ts'
import {locateNeighbourhoods} from './locate-neighbourhoods.ts'
import {moveIntoFreePlots} from './move-into-free-plots.ts'
import type {BuildingModelHashes} from './models/building-model-hashes.ts'
import {placePlot} from './place-plot.ts'
import type {VillageNeighbourhoodCell} from './tables/village-neighbourhood-cells.table.ts'
import type {VillagePlot} from './tables/village-plots.table.ts'

// The Problem whose Neighbourhood an Idea stands in, or null for the
// Brickyard, the same as a plot's problemId.
type Home = string | null

interface VillageRecords {
  collection: Pick<
    Idea,
    | 'id'
    | 'title'
    | 'ideaType'
    | 'stage'
    | 'shelvedFrom'
    | 'scale'
    | 'mergedIntoTitle'
  >[]
  problemLinks: ProblemLink[]
  problems: DatedProblem[]
  modelHashes: ReadonlyMap<string, BuildingModelHashes>
  plots: VillagePlot[]
  neighbourhoodCells: VillageNeighbourhoodCell[]
}

export function planVillage({
  collection,
  problemLinks,
  problems,
  modelHashes,
  plots,
  neighbourhoodCells
}: VillageRecords): {
  plan: VillagePlan
  stalePlots: VillagePlot[]
  freshPlots: VillagePlot[]
  staleCells: VillageNeighbourhoodCell[]
  freshCells: VillageNeighbourhoodCell[]
} {
  const problemsById = new Map(problems.map((problem) => [problem.id, problem]))
  // A merged original counts once, through the Idea it was merged into, so
  // it has no Building.
  const residents = collection.filter((idea) => !isMergedOriginal(idea))
  const ideaIds = new Set(residents.map(({id}) => id))
  const homes = chooseHomes(
    problemLinks.filter(({ideaId}) => ideaIds.has(ideaId)),
    problemsById
  )
  const findHome = (ideaId: string): Home => homes.get(ideaId) ?? null
  const slotsByHome = assignPlots(
    residents.map(({id}) => ({ideaId: id, home: findHome(id)})),
    plots
  )
  const {locationsByProblem, slotsByIdea: neighbourhoodSlots} =
    locateNeighbourhoods(
      listNeighbourhoodPlots(slotsByHome, problems),
      neighbourhoodCells
    )
  const slotsByIdea = new Map([
    ...compactBrickyard(slotsByHome.get(null) ?? new Map<string, number>()),
    ...neighbourhoodSlots
  ])
  const findSlot = (ideaId: string): number => {
    const slot = slotsByIdea.get(ideaId)
    if (slot === undefined) throw new Error(`Idea ${ideaId} has no plot`)
    return slot
  }
  const settledPlots = residents.map(({id}): VillagePlot => ({
    ideaId: id,
    problemId: findHome(id),
    slot: findSlot(id)
  }))

  const settledCells = [...locationsByProblem]
    .flatMap(([problemId, locations]) =>
      locations.map((location, cellNumber): VillageNeighbourhoodCell => ({
        problemId,
        cellNumber,
        location
      }))
    )
    .sort((a, b) => a.location - b.location)
  const findLocation = (problemId: string, slot: number): number =>
    locationsByProblem.get(problemId)?.[findCellNumber(slot)] ?? 0
  const buildings = residents.map((idea): Building => {
    const home = findHome(idea.id)
    const slot = findSlot(idea.id)
    return {
      ideaId: idea.id,
      form: chooseBuildingForm(idea),
      modelHash: chooseModelHash(idea, modelHashes.get(idea.id)),
      shelved: idea.stage === ideaStageSchema.enum.shelved,
      colourKey: idea.ideaType,
      position: placePlot(
        home === null ? null : findSpiralCell(findLocation(home, slot)),
        slot
      ),
      variationSeed: deriveVariationSeed(idea.id),
      homeProblemId: home,
      title: idea.title,
      hoverDetails: describeTypeAndStage(idea)
    }
  })
  const shownNeighbourhoods = [...locationsByProblem]
    .sort(([, [a = 0]], [, [b = 0]]) => a - b)
    .map(([problemId, locations]): Neighbourhood => ({
      problemId,
      title: problemsById.get(problemId)?.title ?? '',
      position: findMiddle(locations)
    }))
  return {
    plan: {
      neighbourhoods: shownNeighbourhoods,
      buildings,
      scenery: [],
      paths: layPaths(
        settledCells.map(({location}) => findSpiralCell(location))
      ),
      roadStage: chooseRoadStage(residents)
    },
    stalePlots: listMissingRows({rows: plots, missingFrom: settledPlots}),
    freshPlots: listMissingRows({rows: settledPlots, missingFrom: plots}),
    staleCells: listMissingRows({
      rows: neighbourhoodCells,
      missingFrom: settledCells
    }),
    freshCells: listMissingRows({
      rows: settledCells,
      missingFrom: neighbourhoodCells
    })
  }
}

// An Idea's home is the Problem it was linked to first, among those it is
// still linked to.
function chooseHomes(
  problemLinks: ProblemLink[],
  problemsById: Map<string, DatedProblem>
): Map<string, string> {
  const firstLinks = new Map<
    string,
    {date: Date | null; problem: DatedProblem}
  >()
  for (const {ideaId, problemId, linkedAt} of problemLinks) {
    const problem = problemsById.get(problemId)
    if (problem === undefined) continue
    const first = firstLinks.get(ideaId)
    if (
      first === undefined ||
      compareDatedTitles(
        {date: linkedAt, title: problem.title},
        {date: first.date, title: first.problem.title}
      ) < 0
    ) {
      firstLinks.set(ideaId, {date: linkedAt, problem})
    }
  }
  return new Map(
    [...firstLinks].map(([ideaId, {problem}]) => [ideaId, problem.id])
  )
}

function assignPlots(
  residents: {ideaId: string; home: Home}[],
  plots: VillagePlot[]
): Map<Home, Map<string, number>> {
  const homesByIdea = new Map(residents.map(({ideaId, home}) => [ideaId, home]))
  const slotsByHome = new Map(
    residents.map(({home}) => [home, new Map<string, number>()])
  )
  for (const {ideaId, problemId, slot} of plots) {
    if (homesByIdea.get(ideaId) !== problemId) continue
    slotsByHome.get(problemId)?.set(ideaId, slot)
  }
  for (const {ideaId, home} of residents) {
    const slots = slotsByHome.get(home)
    if (slots === undefined || slots.has(ideaId)) continue
    const taken = new Set(slots.values())
    slots.set(
      ideaId,
      findFreeNumber((slot) => taken.has(slot))
    )
  }
  return slotsByHome
}

function compactBrickyard(
  slotsByIdea: Map<string, number>
): Map<string, number> {
  const rowCount = Math.ceil(slotsByIdea.size / BRICKYARD_COLUMNS)
  return moveIntoFreePlots(
    slotsByIdea,
    (slot) => slot >= rowCount * BRICKYARD_COLUMNS
  )
}
