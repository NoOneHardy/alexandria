import {findLifecycleStage} from '@alexandria/common/find-lifecycle-stage'
import type {Idea} from '@alexandria/common/idea-schema'
import {lifecycleStageSchema} from '@alexandria/common/lifecycle-stage-schema'
import {countNoun} from '../../shared/services/count-noun'
import {joinTitles} from '../../shared/services/join-titles'
import {listNotes} from './list-notes'
import {listOwnLinks} from './list-own-links'

/** What a Merge leaves on all its Ideas together, in words. */
export function summarizeLeftBehind(originals: readonly Idea[]): string[] {
  const pastSpark = originals.filter(
    (idea) => findLifecycleStage(idea) !== lifecycleStageSchema.enum.spark
  )
  const count = (countIn: (idea: Idea) => number): number =>
    originals.reduce((sum, idea) => sum + countIn(idea), 0)
  return [
    pastSpark.length === 0
      ? null
      : `the stage of ${joinTitles(pastSpark.map(({title}) => title))}`,
    countNoun(
      count(({scale}) => (scale === null ? 0 : 1)),
      'Scale'
    ),
    countNoun(
      count(
        ({questions}) => questions.filter(({answer}) => answer !== null).length
      ),
      'answered Question'
    ),
    countNoun(
      count(({firstStep}) => (firstStep === null ? 0 : 1)),
      'First Step'
    ),
    countNoun(
      count(({contributions}) => listNotes(contributions).length),
      'Note'
    ),
    countNoun(
      count((idea) => listOwnLinks(idea).length),
      'Link'
    ),
    originals.some((idea) => listOwnLinks(idea).length < idea.links.length)
      ? 'what they were merged from'
      : null
  ].filter((part) => part !== null)
}
