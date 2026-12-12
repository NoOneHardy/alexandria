import {Pipe, type PipeTransform} from '@angular/core'
import {ideaMatchesSearch} from '@alexandria/common/idea-matches-search'
import type {Idea} from '@alexandria/common/idea-schema'

@Pipe({name: 'searchIdeas'})
export class SearchIdeasPipe implements PipeTransform {
  transform(ideas: Idea[], search: string): Idea[] {
    return ideas.filter((idea) => ideaMatchesSearch(idea, search))
  }
}
