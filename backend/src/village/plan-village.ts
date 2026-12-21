import type {Building} from '@alexandria/common/building-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {isMergedOriginal} from '@alexandria/common/is-merged-original'
import type {Neighbourhood} from '@alexandria/common/neighbourhood-schema'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import type {ProblemLink} from '../ideas/index.ts'
import type {DatedProblem} from '../problems/index.ts'
import {chooseBuildingForm} from './choose-building-form.ts'
import {describeTypeAndStage} from './describe-type-and-stage.ts'
import {compareDatedTitles} from './compare-dated-titles.ts'
import {findCellNumber} from './find-cell-number.ts'
import {findFreeNumber} from './find-free-number.ts'
import {findMiddle} from './find-middle.ts'
import {findSpiralCell} from './find-spiral-cell.ts'
import {layPaths} from './lay-paths.ts'
import {locateNeighbourhoods} from './locate-neighbourhoods.ts'
import {measureNeighbourhoods} from './measure-neighbourhoods.ts'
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
  plots: VillagePlot[]
  neighbourhoodCells: VillageNeighbourhoodCell[]
}

export function planVillage({
  collection,
  problemLinks,
  problems,
  plots,
  neighbourhoodCells
}: VillageRecords): {
  plan: VillagePlan
  departedIdeaIds: string[]
  newcomerPlots: VillagePlot[]
  changedCells: VillageNeighbourhoodCell[]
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
  const {slotsByIdea, departedIdeaIds, newcomerPlots} = assignPlots(
    residents.map(({id}) => ({ideaId: id, home: findHome(id)})),
    plots
  )

  const {locationsByProblem, changedCells} = locateNeighbourhoods(
    measureNeighbourhoods(homes, slotsByIdea, problemsById),
    neighbourhoodCells
  )
  const findLocation = (problemId: string, slot: number): number =>
    locationsByProblem.get(problemId)?.[findCellNumber(slot)] ?? 0
  const buildings = residents.map((idea): Building => {
    const home = findHome(idea.id)
    const slot = slotsByIdea.get(idea.id) ?? 0
    return {
      ideaId: idea.id,
      form: chooseBuildingForm(idea),
      colourKey: idea.ideaType,
      position: placePlot(
        home === null ? null : findSpiralCell(findLocation(home, slot)),
        slot
      ),
      homeProblemId: home,
      title: idea.title,
      hoverDetails: describeTypeAndStage(idea)
    }
  })
  const shownNeighbourhoods = [
    ...new Set(buildings.flatMap(({homeProblemId}) => homeProblemId ?? []))
  ]
    .sort((a, b) => findLocation(a, 0) - findLocation(b, 0))
    .map((problemId): Neighbourhood => ({
      problemId,
      title: problemsById.get(problemId)?.title ?? '',
      position: findMiddle(locationsByProblem.get(problemId) ?? [])
    }))
  const builtLocations = new Set(
    [...homes].map(([ideaId, problemId]) =>
      findLocation(problemId, slotsByIdea.get(ideaId) ?? 0)
    )
  )
  return {
    plan: {
      neighbourhoods: shownNeighbourhoods,
      buildings,
      scenery: [],
      paths: layPaths([...builtLocations].map(findSpiralCell))
    },
    departedIdeaIds,
    newcomerPlots,
    changedCells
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

// An Idea keeps its plot while its home stays the same. An Idea that leaves
// its home, for another or for no Building at all, frees its plot. An Idea
// that arrives in a home, new or moved, takes the first plot free there, so a
// freed plot goes only to an arrival.
function assignPlots(
  residents: {ideaId: string; home: Home}[],
  plots: VillagePlot[]
): {
  slotsByIdea: Map<string, number>
  departedIdeaIds: string[]
  newcomerPlots: VillagePlot[]
} {
  const homesByIdea = new Map(residents.map(({ideaId, home}) => [ideaId, home]))
  const departedIdeaIds: string[] = []
  const slotsByIdea = new Map<string, number>()
  const takenSlots = new Map<Home, Set<number>>()
  const takeSlot = (home: Home, slot: number) => {
    const taken = takenSlots.get(home) ?? new Set()
    taken.add(slot)
    takenSlots.set(home, taken)
  }
  for (const {ideaId, problemId, slot} of plots) {
    const home = homesByIdea.get(ideaId)
    if (home !== problemId) {
      departedIdeaIds.push(ideaId)
      continue
    }
    slotsByIdea.set(ideaId, slot)
    takeSlot(problemId, slot)
  }
  const newcomerPlots = residents
    .filter(({ideaId}) => !slotsByIdea.has(ideaId))
    .map(({ideaId, home}): VillagePlot => {
      const slot = findFreeNumber(takenSlots.get(home) ?? new Set())
      takeSlot(home, slot)
      slotsByIdea.set(ideaId, slot)
      return {ideaId, problemId: home, slot}
    })
  return {slotsByIdea, departedIdeaIds, newcomerPlots}
}
