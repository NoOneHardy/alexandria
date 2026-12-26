import type {Idea} from '@alexandria/common/idea-schema'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {IdeaNeed} from '../../shared/models/idea-need'
import {findIdeaNeed} from '../../shared/services/find-idea-need'
import type {NeedsYouEntry} from '../models/needs-you-entry'

const {merge} = proposalKindSchema.enum
// In the order in which `findIdeaNeed` looks for them.
const RANKS: Record<IdeaNeed['kind'], number> = {
  'core-statement': 0,
  merge: 0,
  question: 1,
  move: 2,
  refuted: 3
}

/**
 * Everything that needs the person, ordered by reason and then by the latest
 * change. A Merge Proposal is one entry for all its Ideas, also when these need
 * the person for something else first.
 */
export function listNeedsYouEntries(
  ideas: readonly Idea[],
  openProposals: readonly Proposal[],
  now: number
): NeedsYouEntry[] {
  const merges = openProposals.filter(({kind}) => kind === merge)
  const entries = new Map<string, NeedsYouEntry>()
  for (const idea of ideas.toSorted(compareByLatestChange)) {
    const need = findIdeaNeed(idea, openProposals, now)
    if (need !== null && need.kind !== merge) {
      entries.set(idea.id, {key: idea.id, ideaIds: [idea.id], need})
    }
    const mergeNeed = findIdeaNeed(idea, merges, now)
    if (mergeNeed?.kind !== merge) continue
    for (const proposal of mergeNeed.proposals) {
      const known = entries.get(proposal.id)
      entries.set(proposal.id, {
        key: proposal.id,
        ideaIds: known ? [...known.ideaIds, idea.id] : [idea.id],
        need: {kind: merge, proposals: [proposal]}
      })
    }
  }
  return [...entries.values()].sort(
    (one, other) => RANKS[one.need.kind] - RANKS[other.need.kind]
  )
}

function compareByLatestChange(one: Idea, other: Idea): number {
  return findLatestChange(other) - findLatestChange(one)
}

// A Contribution without a date counts as older than any other.
function findLatestChange({contributions}: Idea): number {
  return contributions.reduce(
    (latest, {createdAt}) =>
      createdAt === null ? latest : Math.max(latest, Date.parse(createdAt)),
    0
  )
}
