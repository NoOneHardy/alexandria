import {Pipe, type PipeTransform} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {listNotes} from '../services/list-notes'

@Pipe({name: 'hasNote'})
export class HasNotePipe implements PipeTransform {
  transform({contributions}: Idea): boolean {
    return listNotes(contributions).length > 0
  }
}
