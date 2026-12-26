import {Pipe, type PipeTransform} from '@angular/core'
import {ideaMatchesSearch} from '@alexandria/common/idea-matches-search'
import type {Idea} from '@alexandria/common/idea-schema'
import {textMatchesSearch} from '@alexandria/common/text-matches-search'
import type {IdeaListFilter} from '../../shared/models/idea-list-filter'

@Pipe({name: 'filterIdeas'})
export class FilterIdeasPipe implements PipeTransform {
  transform(
    ideas: Idea[],
    {search, ideaType, problemId}: IdeaListFilter
  ): Idea[] {
    return ideas.filter(
      (idea) =>
        (ideaType === '' || idea.ideaType === ideaType) &&
        (problemId === '' || idea.problems.some(({id}) => id === problemId)) &&
        (ideaMatchesSearch(idea, search) ||
          textMatchesSearch([idea.graduationLink], search))
    )
  }
}
