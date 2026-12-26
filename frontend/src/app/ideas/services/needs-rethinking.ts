import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {isMovableStage} from '@alexandria/common/is-movable-stage'
import {DAY_MS} from './day-ms'
import {listRefutedAssumptions} from './list-refuted-assumptions'

const {shelved, graduated} = ideaStageSchema.enum
const RETHINKING_DAYS = 14
const {'assumption-state-changed': stateChangedKind} =
  contributionKindSchema.enum

/**
 * Whether a Refuted Assumption is what the Idea needs a person for now: it was
 * Refuted in the last 14 days, and nothing that comes first is waiting, such as
 * a Proposal, a Blocking Question or the move to the next stage.
 */
export function needsRethinking(
  idea: Idea,
  hasOpenProposal: boolean,
  now = Date.now()
): boolean {
  const {stage, questions, missingRequirements} = idea
  if (hasOpenProposal || stage === shelved || stage === graduated) return false
  const blockingQuestionWaits =
    stage !== null &&
    questions.some(({blocking, answer}) => blocking && answer === null)
  const canMove = isMovableStage(stage) && missingRequirements.length === 0
  return (
    !blockingQuestionWaits &&
    !canMove &&
    now - findLatestRefutation(idea) < RETHINKING_DAYS * DAY_MS
  )
}

// A Contribution without a date counts as older than any other.
function findLatestRefutation(idea: Idea): number {
  const refutedIds = new Set(listRefutedAssumptions(idea).map(({id}) => id))
  return idea.contributions
    .filter(
      ({kind, body, assumptionId}) =>
        kind === stateChangedKind &&
        body === 'refuted' &&
        assumptionId !== null &&
        refutedIds.has(assumptionId)
    )
    .reduce(
      (latest, {createdAt}) =>
        createdAt === null ? latest : Math.max(latest, Date.parse(createdAt)),
      0
    )
}
