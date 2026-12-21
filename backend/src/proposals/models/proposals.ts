import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import type {ListProposalsQuery} from '@alexandria/common/list-proposals-query-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {ProposeCoreStatement} from '@alexandria/common/propose-core-statement-schema'
import type {ProposeMerge} from '@alexandria/common/propose-merge-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import type {Actor} from '../../shared/models/actor.ts'
import type {AgentActor} from '../../shared/models/agent-actor.ts'

export interface Proposals {
  /** @throws IdeaNotFoundError, IdeaMergedError */
  proposeCoreStatement(
    actor: AgentActor,
    proposed: ProposeCoreStatement
  ): Proposal
  /** @throws IdeaNotFoundError, IdeaMergedError, IdeaNotMergeableError */
  proposeMerge(actor: AgentActor, proposed: ProposeMerge): Proposal
  /** In the order they were made. */
  list(query?: ListProposalsQuery): Proposal[]
  /** @throws IdeaNotFoundError */
  listOpenForIdea(ideaId: string): Proposal[]
  /** Applies the Proposal, with the Title and Core Statement given in place of the proposed ones. @throws ProposalNotFoundError, ProposalAlreadyDecidedError, ProposalStaleError, ProposalWithoutTitleError, IdeaTitleTakenError */
  approve(actor: Actor, approval: ApproveProposal): Proposal
  /** @throws ProposalNotFoundError, ProposalAlreadyDecidedError, ProposalStaleError */
  reject(actor: Actor, rejection: RejectProposal): Proposal
}
