import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {listRefutedAssumptions} from './list-refuted-assumptions'

const {'assumption-state-changed': stateChangedKind} =
  contributionKindSchema.enum

/**
 * When an Assumption that is still Refuted was last Refuted. Null when there is
 * none, or when no Contribution for it has a date.
 */
export function findLatestRefutation(
  idea: Pick<Idea, 'assumptions' | 'contributions'>
): string | null {
  const refutedIds = new Set(listRefutedAssumptions(idea).map(({id}) => id))
  return idea.contributions
    .filter(
      ({kind, body, assumptionId}) =>
        kind === stateChangedKind &&
        body === 'refuted' &&
        assumptionId !== null &&
        refutedIds.has(assumptionId)
    )
    .reduce<string | null>(
      (latest, {createdAt}) =>
        createdAt !== null &&
        (latest === null || Date.parse(createdAt) > Date.parse(latest))
          ? createdAt
          : latest,
      null
    )
}
