import type {ProposalForm} from '../../shared/models/proposal-form'

/** A Core Statement Proposal that was decided elsewhere or turned stale while the person was at it. */
export interface OvertakenProposal {
  proposalId: string
  /** Why it can no longer be decided. */
  explanation: string
  /** What the person had written in one of its forms. */
  written: {form: ProposalForm; formKey: string; text: string} | null
}
