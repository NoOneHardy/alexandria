import * as z from 'zod'
import {coreStatementSchema} from './core-statement-schema.ts'
import {titleSchema} from './title-schema.ts'

export const approveProposalBodySchema = z.object({
  title: titleSchema.optional(),
  coreStatement: coreStatementSchema.optional()
})

export type ApproveProposalBody = z.input<typeof approveProposalBodySchema>
