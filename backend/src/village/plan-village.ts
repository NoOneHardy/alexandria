import type {Building} from '@alexandria/common/building-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Neighbourhood} from '@alexandria/common/neighbourhood-schema'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import type {ProblemLink} from '../ideas/index.ts'
import type {DatedProblem} from '../problems/index.ts'
import {chooseBuildingForm} from './choose-building-form.ts'
import {describeBuilding} from './describe-building.ts'
import {compareDatedTitles} from './compare-dated-titles.ts'
import {findFreeNumber} from './find-free-number.ts'
import {findSpiralCell} from './find-spiral-cell.ts'
import {layPaths} from './lay-paths.ts'
import {placeCell} from './place-cell.ts'
import {placePlot} from './place-plot.ts'
import type {VillageNeighbourhood} from './tables/village-neighbourhoods.table.ts'
import type {VillagePlot} from './tables/village-plots.table.ts'

// The Problem whose Neighbourhood an Idea stands in, or null for the
// Brickyard, the same as a plot's problemId.
type Home = string | null

interface VillageRecords {
  collection: Pick<
    Idea,
    'id' | 'coreStatement' | 'ideaType' | 'stage' | 'shelvedFrom' | 'scale'
  >[]
  problemLinks: ProblemLink[]
  problems: DatedProblem[]
  plots: VillagePlot[]
  neighbourhoods: VillageNeighbourhood[]
}

export function planVillage({
  collection,
  problemLinks,
  problems,
  plots,
  neighbourhoods
}: VillageRecords): {
  plan: VillagePlan
  departedIdeaIds: string[]
  newcomerPlots: VillagePlot[]
  newcomerNeighbourhoods: VillageNeighbourhood[]
} {
  const problemsById = new Map(problems.map((problem) => [problem.id, problem]))
  const ideaIds = new Set(collection.map(({id}) => id))
  const homes = chooseHomes(
    problemLinks.filter(({ideaId}) => ideaIds.has(ideaId)),
    problemsById
  )
  const findHome = (ideaId: string): Home => homes.get(ideaId) ?? null
  const locations = new Map(
    neighbourhoods.map(({problemId, location}) => [problemId, location])
  )
  const newcomerNeighbourhoods = locateNewNeighbourhoods(
    [...new Set(homes.values())]
      .filter((problemId) => !locations.has(problemId))
      .flatMap((problemId) => problemsById.get(problemId) ?? []),
    locations
  )
  const {slotsByIdea, departedIdeaIds, newcomerPlots} = assignPlots(
    collection.map(({id}) => ({ideaId: id, home: findHome(id)})),
    plots
  )

  const findCell = (problemId: string) =>
    findSpiralCell(locations.get(problemId) ?? 0)
  const buildings = collection.map((idea): Building => {
    const home = findHome(idea.id)
    return {
      ideaId: idea.id,
      form: chooseBuildingForm(idea),
      colourKey: idea.ideaType,
      position: placePlot(
        home === null ? null : findCell(home),
        slotsByIdea.get(idea.id) ?? 0
      ),
      homeProblemId: home,
      hoverText: describeBuilding(idea)
    }
  })
  const shownNeighbourhoods = [
    ...new Set(buildings.flatMap(({homeProblemId}) => homeProblemId ?? []))
  ]
    .sort((a, b) => (locations.get(a) ?? 0) - (locations.get(b) ?? 0))
    .map((problemId): Neighbourhood => ({
      problemId,
      title: problemsById.get(problemId)?.title ?? '',
      position: placeCell(findCell(problemId))
    }))
  return {
    plan: {
      neighbourhoods: shownNeighbourhoods,
      buildings,
      scenery: [],
      paths: layPaths(
        shownNeighbourhoods.map(({problemId}) => findCell(problemId))
      )
    },
    departedIdeaIds,
    newcomerPlots,
    newcomerNeighbourhoods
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

// Gives each arriving Problem the next free place on the spiral, in the order
// the Problems were created, and adds it to locations.
function locateNewNeighbourhoods(
  arrivingProblems: DatedProblem[],
  locations: Map<string, number>
): VillageNeighbourhood[] {
  const taken = new Set(locations.values())
  return arrivingProblems
    .toSorted((a, b) =>
      compareDatedTitles(
        {date: a.createdAt, title: a.title},
        {date: b.createdAt, title: b.title}
      )
    )
    .map(({id}) => {
      const location = findFreeNumber(taken)
      taken.add(location)
      locations.set(id, location)
      return {problemId: id, location}
    })
}

// An Idea keeps its plot while its home stays the same. An Idea that arrives
// in a home, new or moved, takes the first plot free there, so a plot freed by
// one leaving goes only to an arrival.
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
    if (home !== undefined && home !== problemId) {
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
