import type {Idea} from '@alexandria/common/idea-schema'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {buildMergeProposalAddress} from '../../shared/services/build-merge-proposal-address'
import {describeProposal} from '../../shared/services/describe-proposal'
import {joinTitles} from '../../shared/services/join-titles'
import type {ListedProposal} from '../models/listed-proposal'

const {merge} = proposalKindSchema.enum
const DRAWN_IDEAS_MAX = 3

/** The Proposals for the list, newest first. */
export function listProposals(
  proposals: readonly Proposal[],
  ideas: readonly Idea[]
): ListedProposal[] {
  return proposals
    .toSorted(
      (one, other) => Date.parse(other.createdAt) - Date.parse(one.createdAt)
    )
    .map((proposal) => {
      const {id, agentName, createdAt, coreStatement} = proposal
      const isMerge = proposal.kind === merge
      const ideaIds = isMerge
        ? proposal.originals.map((original) => original.id)
        : [proposal.ideaId]
      return {
        id,
        agentName,
        createdAt,
        title: describeProposal(proposal),
        detail: isMerge
          ? joinTitles(proposal.originals.map(({title}) => title))
          : coreStatement,
        address: isMerge
          ? buildMergeProposalAddress(id)
          : ['/ideas', proposal.ideaId ?? ''],
        isMerge,
        drawnIdeas: ideaIds
          .slice(0, DRAWN_IDEAS_MAX)
          .flatMap((ideaId) => ideas.find((idea) => idea.id === ideaId) ?? []),
        furtherIdeaCount: Math.max(0, ideaIds.length - DRAWN_IDEAS_MAX)
      }
    })
}
