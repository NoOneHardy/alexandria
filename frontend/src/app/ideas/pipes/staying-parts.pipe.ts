import {Pipe, type PipeTransform} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {countNoun} from '../../shared/services/count-noun'
import {joinParts} from '../../shared/services/join-parts'
import {listNotes} from '../services/list-notes'
import {listOwnLinks} from '../services/list-own-links'

/** Says what of an Idea its Hand-off Brief leaves out, which stays on it. */
@Pipe({name: 'stayingParts'})
export class StayingPartsPipe implements PipeTransform {
  transform(idea: Pick<Idea, 'contributions' | 'links'>): string {
    const counted = [
      countNoun(listNotes(idea.contributions).length, 'Note'),
      countNoun(listOwnLinks(idea).length, 'Link')
    ].filter((part) => part !== null)
    return counted.length === 0
      ? 'The History stays here on the Idea.'
      : `${joinParts([...counted, 'the History'])} stay here on the Idea.`
  }
}
