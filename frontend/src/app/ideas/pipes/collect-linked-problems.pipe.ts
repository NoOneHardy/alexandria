import {Pipe, type PipeTransform} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'

@Pipe({name: 'collectLinkedProblems'})
export class CollectLinkedProblemsPipe implements PipeTransform {
  transform(ideas: Idea[]): Idea['problems'] {
    const problemsById = new Map(
      ideas.flatMap(({problems}) =>
        problems.map((problem) => [problem.id, problem])
      )
    )
    return [...problemsById.values()].sort((first, second) =>
      first.statement.localeCompare(second.statement)
    )
  }
}
