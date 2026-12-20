import type * as z from 'zod'
import {approveProposalBodySchema} from './approve-proposal-body-schema.ts'
import {proposalIdSchema} from './proposal-id-schema.ts'

export const approveProposalSchema = proposalIdSchema.extend(
  approveProposalBodySchema.shape
)

export type ApproveProposal = z.infer<typeof approveProposalSchema>
