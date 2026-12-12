import {Pipe, type PipeTransform} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'

@Pipe({name: 'searchIdeas'})
export class SearchIdeasPipe implements PipeTransform {
  transform(ideas: Idea[], search: string): Idea[] {
    const normalisedSearch = search.trim().toLowerCase()
    if (normalisedSearch === '') return ideas
    return ideas.filter(({title, coreStatement, firstStep}) =>
      [title, coreStatement, firstStep ?? ''].some((text) =>
        text.toLowerCase().includes(normalisedSearch)
      )
    )
  }
}
