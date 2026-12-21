import type {DatedProblem} from '../problems/index.ts'
import {compareDatedTitles} from './compare-dated-titles.ts'
import type {NeighbourhoodPlots} from './models/neighbourhood-plots.ts'

// New Neighbourhoods are placed in the order of this list, so they follow the
// order their Problems were created in.
export function listNeighbourhoodPlots(
  slotsByHome: ReadonlyMap<string | null, ReadonlyMap<string, number>>,
  problems: DatedProblem[]
): NeighbourhoodPlots[] {
  return problems
    .toSorted((a, b) =>
      compareDatedTitles(
        {date: a.createdAt, title: a.title},
        {date: b.createdAt, title: b.title}
      )
    )
    .flatMap(({id}) => {
      const slotsByIdea = slotsByHome.get(id)
      return slotsByIdea === undefined ? [] : {problemId: id, slotsByIdea}
    })
}
