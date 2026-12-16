import type {Building} from '@alexandria/common/building-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Neighbourhood} from '@alexandria/common/neighbourhood-schema'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import type {ProblemLink} from '../ideas/index.ts'
import type {DatedProblem} from '../problems/index.ts'
import {chooseBuildingForm} from './choose-building-form.ts'
import {compareDatedProblems} from './compare-dated-problems.ts'
import {findSpiralCell} from './find-spiral-cell.ts'
import {layPaths} from './lay-paths.ts'
import {placeCell} from './place-cell.ts'
import {placePlot} from './place-plot.ts'
import type {VillageNeighbourhood} from './tables/village-neighbourhoods.table.ts'
import type {VillagePlot} from './tables/village-plots.table.ts'

const BRICKYARD = ''

interface VillageRecords {
  collection: Pick<
    Idea,
    'id' | 'ideaType' | 'stage' | 'shelvedFrom' | 'scale'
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
  const homes = chooseHomes(problemLinks, problemsById)

  const locations = new Map(
    neighbourhoods.map(({problemId, location}) => [problemId, location])
  )
  const takenLocations = new Set(locations.values())
  const newcomerNeighbourhoods: VillageNeighbourhood[] = []
  let freeLocation = 0
  const arrivingProblems = [...new Set(homes.values())]
    .filter((problemId) => !locations.has(problemId))
    .flatMap((problemId) => problemsById.get(problemId) ?? [])
    .sort((a, b) =>
      compareDatedProblems(
        {date: a.createdAt, problem: a},
        {date: b.createdAt, problem: b}
      )
    )
  for (const {id} of arrivingProblems) {
    while (takenLocations.has(freeLocation)) freeLocation += 1
    locations.set(id, freeLocation)
    takenLocations.add(freeLocation)
    newcomerNeighbourhoods.push({problemId: id, location: freeLocation})
  }

  const homeOf = (ideaId: string) => homes.get(ideaId) ?? BRICKYARD
  const keptPlots = plots.filter(
    ({ideaId, problemId}) =>
      !collection.some(({id}) => id === ideaId) ||
      (problemId ?? BRICKYARD) === homeOf(ideaId)
  )
  const keptIdeaIds = new Set(keptPlots.map(({ideaId}) => ideaId))
  const departedIdeaIds = plots
    .filter(({ideaId}) => !keptIdeaIds.has(ideaId))
    .map(({ideaId}) => ideaId)
  const slotsByIdea = new Map(keptPlots.map(({ideaId, slot}) => [ideaId, slot]))
  const takenSlots = new Map<string, Set<number>>()
  const takeSlot = (home: string, slot: number) => {
    const taken = takenSlots.get(home) ?? new Set()
    taken.add(slot)
    takenSlots.set(home, taken)
  }
  for (const {problemId, slot} of keptPlots)
    takeSlot(problemId ?? BRICKYARD, slot)
  const newcomerPlots: VillagePlot[] = []
  for (const {id} of collection) {
    if (slotsByIdea.has(id)) continue
    const home = homeOf(id)
    const taken = takenSlots.get(home) ?? new Set()
    let slot = 0
    while (taken.has(slot)) slot += 1
    takeSlot(home, slot)
    slotsByIdea.set(id, slot)
    newcomerPlots.push({
      ideaId: id,
      problemId: home === BRICKYARD ? null : home,
      slot
    })
  }

  const cellOf = (problemId: string) =>
    findSpiralCell(locations.get(problemId) ?? 0)
  const buildings = collection.map((idea): Building => {
    const home = homeOf(idea.id)
    return {
      ideaId: idea.id,
      form: chooseBuildingForm(idea),
      colourKey: idea.ideaType,
      position: placePlot(
        home === BRICKYARD ? null : cellOf(home),
        slotsByIdea.get(idea.id) ?? 0
      ),
      homeProblemId: home === BRICKYARD ? null : home
    }
  })
  const shownProblemIds = new Set(
    buildings.flatMap(({homeProblemId}) => homeProblemId ?? [])
  )
  const shownNeighbourhoods = [...shownProblemIds]
    .sort((a, b) => (locations.get(a) ?? 0) - (locations.get(b) ?? 0))
    .map((problemId): Neighbourhood => ({
      problemId,
      title: problemsById.get(problemId)?.title ?? '',
      position: placeCell(cellOf(problemId))
    }))
  return {
    plan: {
      neighbourhoods: shownNeighbourhoods,
      buildings,
      scenery: [],
      paths: layPaths(
        shownNeighbourhoods.map(({problemId}) => cellOf(problemId))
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
    const link = {date: linkedAt, problem}
    const first = firstLinks.get(ideaId)
    if (first === undefined || compareDatedProblems(link, first) < 0) {
      firstLinks.set(ideaId, link)
    }
  }
  return new Map(
    [...firstLinks].map(([ideaId, {problem}]) => [ideaId, problem.id])
  )
}
