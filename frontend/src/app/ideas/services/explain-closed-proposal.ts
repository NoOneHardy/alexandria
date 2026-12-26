import type {Account} from '@alexandria/common/account-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {proposalStateSchema} from '@alexandria/common/proposal-state-schema'
import {joinTitles} from '../../shared/services/join-titles'

const {approved, rejected} = proposalStateSchema.enum

/** Says why a Merge Proposal can no longer be decided. */
export function explainClosedProposal(
  proposal: MergeProposal,
  ideas: readonly Idea[],
  account: Pick<Account, 'id'> | null
): string {
  const {state, decidingAccountId, decidingAccountName} = proposal
  const decider =
    decidingAccountId === account?.id
      ? 'You'
      : (decidingAccountName ?? 'Someone')
  if (state === approved) {
    return `${decider} approved it. The new Idea is “${proposal.approvedTitle ?? proposal.title}”.`
  }
  if (state === rejected) return `${decider} rejected it.`
  const reasons = explainStaleness(proposal, ideas)
  return reasons.length > 0
    ? reasons.join(' ')
    : 'One of its Ideas was changed so that it can no longer be merged. Nothing was merged.'
}

function explainStaleness(
  {originals}: MergeProposal,
  ideas: readonly Idea[]
): string[] {
  const deleted: string[] = []
  const graduated: string[] = []
  const retyped: string[] = []
  const mergedByNewIdea = new Map<string, string[]>()
  for (const {id, title} of originals) {
    const idea = ideas.find((listed) => listed.id === id)
    const quoted = `“${title}”`
    if (idea === undefined) deleted.push(quoted)
    else if (idea.mergedIntoTitle !== null) {
      const merged = mergedByNewIdea.get(idea.mergedIntoTitle) ?? []
      mergedByNewIdea.set(idea.mergedIntoTitle, [...merged, quoted])
    } else if (idea.stage === ideaStageSchema.enum.graduated) {
      graduated.push(quoted)
    } else if (idea.stage === null) retyped.push(quoted)
  }
  const say = (titles: string[], one: string, several: string): string[] =>
    titles.length === 0
      ? []
      : [`${joinTitles(titles)} ${titles.length === 1 ? one : several}.`]
  return [
    ...[...mergedByNewIdea].map(
      ([newTitle, titles]) => `${joinTitles(titles)} went into “${newTitle}”.`
    ),
    ...say(deleted, 'was deleted', 'were deleted'),
    ...say(graduated, 'has Graduated', 'have Graduated'),
    ...say(retyped, 'is now of type Other', 'are now of type Other')
  ]
}
