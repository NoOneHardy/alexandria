import {Pipe, type PipeTransform} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import type {ProblemFilterOption} from '../models/problem-filter-option'

@Pipe({name: 'problemFilterOptions'})
export class ProblemFilterOptionsPipe implements PipeTransform {
  transform(
    ideas: Idea[],
    chosenProblemId: string | null
  ): ProblemFilterOption[] {
    const problemsById = new Map(
      ideas.flatMap(({problems}) =>
        problems.map((problem) => [problem.id, problem])
      )
    )
    const linkedProblems = [...problemsById.values()].sort((first, second) =>
      first.statement.localeCompare(second.statement)
    )
    return chosenProblemId === null || problemsById.has(chosenProblemId)
      ? linkedProblems
      : [...linkedProblems, {id: chosenProblemId, statement: null}]
  }
}
