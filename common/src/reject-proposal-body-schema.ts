import * as z from 'zod'
import {rejectionReasonSchema} from './rejection-reason-schema.ts'

export const rejectProposalBodySchema = z.object({
  rejectionReason: rejectionReasonSchema.optional()
})

export type RejectProposalBody = z.input<typeof rejectProposalBodySchema>
