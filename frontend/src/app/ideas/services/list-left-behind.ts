import {findLifecycleStage} from '@alexandria/common/find-lifecycle-stage'
import type {Idea} from '@alexandria/common/idea-schema'
import {lifecycleStageSchema} from '@alexandria/common/lifecycle-stage-schema'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import {countNoun} from '../../shared/services/count-noun'
import {listNotes} from './list-notes'
import {listOwnLinks} from './list-own-links'

/** What of an Idea a Merge leaves on it, in words. */
export function listLeftBehind(idea: Idea): string[] {
  const stage = findLifecycleStage(idea)
  const ownLinks = listOwnLinks(idea)
  const answered = idea.questions.filter(({answer}) => answer !== null)
  return [
    stage === null || stage === lifecycleStageSchema.enum.spark
      ? null
      : `the stage ${STAGE_LABELS[stage]}`,
    idea.scale === null ? null : `Scale ${SCALE_LABELS[idea.scale]}`,
    countNoun(answered.length, 'answered Question'),
    idea.firstStep === null ? null : 'the First Step',
    countNoun(listNotes(idea.contributions).length, 'Note'),
    countNoun(ownLinks.length, 'Link'),
    ownLinks.length < idea.links.length ? 'what it was merged from' : null
  ].filter((part) => part !== null)
}
