import type {DatedProblem} from '../problems/index.ts'
import {compareDatedTitles} from './compare-dated-titles.ts'
import {findCellNumber} from './find-cell-number.ts'
import type {NeighbourhoodSize} from './models/neighbourhood-size.ts'

// New Neighbourhoods are placed in the order of these sizes, so they follow
// the order their Problems were created in.
export function measureNeighbourhoods(
  homes: Map<string, string>,
  slotsByIdea: Map<string, number>,
  problemsById: Map<string, DatedProblem>
): NeighbourhoodSize[] {
  const slotsByProblem = new Map<string, number[]>()
  for (const [ideaId, problemId] of homes) {
    slotsByProblem.set(problemId, [
      ...(slotsByProblem.get(problemId) ?? []),
      slotsByIdea.get(ideaId) ?? 0
    ])
  }
  return [...problemsById.values()]
    .toSorted((a, b) =>
      compareDatedTitles(
        {date: a.createdAt, title: a.title},
        {date: b.createdAt, title: b.title}
      )
    )
    .flatMap(({id}) => {
      const slots = slotsByProblem.get(id)
      if (slots === undefined) return []
      return {
        problemId: id,
        buildingCount: slots.length,
        cellCount: findCellNumber(Math.max(...slots)) + 1
      }
    })
}
