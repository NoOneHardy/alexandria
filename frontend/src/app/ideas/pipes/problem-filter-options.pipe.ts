import {Pipe, type PipeTransform} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import type {ProblemFilterOption} from '../models/problem-filter-option'

@Pipe({name: 'problemFilterOptions'})
export class ProblemFilterOptionsPipe implements PipeTransform {
  transform(
    ideas: Idea[],
    chosen: ProblemFilterOption | null
  ): ProblemFilterOption[] {
    const titlesById = new Map(
      ideas.flatMap(({problems}) => problems.map(({id, title}) => [id, title]))
    )
    const linkedProblems = [...titlesById]
      .map(([id, title]) => ({id, title}))
      .sort((first, second) => first.title.localeCompare(second.title))
    return chosen === null || titlesById.has(chosen.id)
      ? linkedProblems
      : [...linkedProblems, chosen]
  }
}
