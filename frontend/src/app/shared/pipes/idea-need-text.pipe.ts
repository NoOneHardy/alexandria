import {Pipe, type PipeTransform} from '@angular/core'
import {lifecycleStageSchema} from '@alexandria/common/lifecycle-stage-schema'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import type {IdeaNeed} from '../models/idea-need'

const MOST_TITLES_IN_FULL = 3
const titleList = new Intl.ListFormat('en-GB', {type: 'conjunction'})

@Pipe({name: 'ideaNeedText'})
export class IdeaNeedTextPipe implements PipeTransform {
  /**
   * Why an Idea needs the person, in a few words. With the id of the Idea it
   * stands at, a Merge names the other Ideas.
   */
  transform(need: IdeaNeed, ideaId?: string): string {
    switch (need.kind) {
      case 'core-statement':
        return 'Proposal to decide'
      case 'merge':
        return describeMerges(need.proposals, ideaId)
      case 'question':
        return need.openCount === 1
          ? 'Blocking Question open'
          : `${String(need.openCount)} Blocking Questions open`
      case 'move':
        return need.nextStage === lifecycleStageSchema.enum.graduated
          ? 'Can graduate'
          : `Can move to ${STAGE_LABELS[need.nextStage]}`
      case 'refuted':
        return 'Assumption Refuted'
    }
  }
}

function describeMerges(proposals: MergeProposal[], ideaId?: string): string {
  if (proposals.length > 1) {
    return `${String(proposals.length)} Merges to decide`
  }
  if (ideaId === undefined) return 'Merge to decide'
  const others = proposals.flatMap(({originals}) =>
    originals.filter(({id}) => id !== ideaId).map(({title}) => title)
  )
  return `Merge with ${listTitles(others)} to decide`
}

function listTitles(titles: string[]): string {
  if (titles.length <= MOST_TITLES_IN_FULL) return titleList.format(titles)
  const [first = '', second = ''] = titles
  return `${first}, ${second} and ${String(titles.length - 2)} more`
}
