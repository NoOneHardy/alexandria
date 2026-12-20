import * as z from 'zod'
import {coreStatementSchema} from './core-statement-schema.ts'

export const approveProposalBodySchema = z.object({
  coreStatement: coreStatementSchema.optional()
})

export type ApproveProposalBody = z.input<typeof approveProposalBodySchema>
