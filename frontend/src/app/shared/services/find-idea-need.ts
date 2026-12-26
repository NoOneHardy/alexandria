import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {isMergedOriginal} from '@alexandria/common/is-merged-original'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {CoreStatementProposal} from '@alexandria/common/core-statement-proposal-schema'
import type {IdeaNeed} from '../models/idea-need'
import {DAY_MS} from './day-ms'
import {findLatestRefutation} from './find-latest-refutation'
import {findNextStage} from './find-next-stage'
import {listOpenBlockingQuestions} from './list-open-blocking-questions'
import {RETHINKING_DAYS} from './rethinking-days'

const {shelved, graduated} = ideaStageSchema.enum
const {merge, 'core-statement-rewrite': rewrite} = proposalKindSchema.enum

/**
 * The first reason why an Idea needs the person: a Proposal waits, a Blocking
 * Question has no answer, it can move to its next stage, or an Assumption was
 * Refuted in the last 14 days. Null when it needs nothing.
 */
export function findIdeaNeed(
  idea: Pick<
    Idea,
    | 'id'
    | 'stage'
    | 'mergedIntoTitle'
    | 'missingRequirements'
    | 'questions'
    | 'assumptions'
    | 'contributions'
  >,
  openProposals: readonly Proposal[],
  now = Date.now()
): IdeaNeed | null {
  if (isMergedOriginal(idea) || idea.stage === shelved) return null
  const proposal = openProposals.find(
    (open): open is CoreStatementProposal =>
      open.kind === rewrite && open.ideaId === idea.id
  )
  if (proposal !== undefined) return {kind: 'core-statement', proposal}
  if (idea.stage === graduated) return null

  const proposals = openProposals.filter(
    (open): open is MergeProposal =>
      open.kind === merge && open.originals.some(({id}) => id === idea.id)
  )
  if (proposals.length > 0) return {kind: 'merge', proposals}

  const openCount = listOpenBlockingQuestions(idea).length
  if (idea.stage !== null && openCount > 0) return {kind: 'question', openCount}

  const nextStage = findNextStage(idea)
  if (nextStage !== null && idea.missingRequirements.length === 0) {
    return {kind: 'move', nextStage}
  }

  const refutedAt = findLatestRefutation(idea)
  return refutedAt !== null &&
    now - Date.parse(refutedAt) < RETHINKING_DAYS * DAY_MS
    ? {kind: 'refuted'}
    : null
}
