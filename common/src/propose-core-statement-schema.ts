import * as z from 'zod'
import {coreStatementSchema} from './core-statement-schema.ts'
import {ideaIdSchema} from './idea-id-schema.ts'
import {proposalReasonSchema} from './proposal-reason-schema.ts'

export const proposeCoreStatementSchema = ideaIdSchema.extend({
  coreStatement: coreStatementSchema,
  reason: proposalReasonSchema
})

export type ProposeCoreStatement = z.infer<typeof proposeCoreStatementSchema>
