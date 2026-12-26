import {Pipe, type PipeTransform} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import type {ProblemFilterOption} from '../models/problem-filter-option'

@Pipe({name: 'problemFilterOptions'})
export class ProblemFilterOptionsPipe implements PipeTransform {
  /** `chosenProblemId` is an empty string while no Problem is chosen. */
  transform(ideas: Idea[], chosenProblemId: string): ProblemFilterOption[] {
    const titlesById = new Map(
      ideas.flatMap(({problems}) => problems.map(({id, title}) => [id, title]))
    )
    const linkedProblems = [...titlesById]
      .map(([id, title]) => ({id, title}))
      .sort((first, second) => first.title.localeCompare(second.title))
    return chosenProblemId === '' || titlesById.has(chosenProblemId)
      ? linkedProblems
      : [...linkedProblems, {id: chosenProblemId, title: null}]
  }
}
