import type * as z from 'zod'
import {proposalIdSchema} from './proposal-id-schema.ts'
import {rejectProposalBodySchema} from './reject-proposal-body-schema.ts'

export const rejectProposalSchema = proposalIdSchema.extend(
  rejectProposalBodySchema.shape
)

export type RejectProposal = z.infer<typeof rejectProposalSchema>
