import {Pipe, type PipeTransform} from '@angular/core'

@Pipe({name: 'ideaCount'})
export class IdeaCountPipe implements PipeTransform {
  transform(count: number): string {
    return count === 1 ? '1 Idea' : `${String(count)} Ideas`
  }
}
