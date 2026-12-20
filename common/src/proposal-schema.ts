import * as z from 'zod'
import {coreStatementSchema} from './core-statement-schema.ts'
import {proposalKindSchema} from './proposal-kind-schema.ts'
import {proposalReasonSchema} from './proposal-reason-schema.ts'
import {proposalStateSchema} from './proposal-state-schema.ts'
import {rejectionReasonSchema} from './rejection-reason-schema.ts'
import {titleSchema} from './title-schema.ts'

export const proposalSchema = z.object({
  id: z.string(),
  kind: proposalKindSchema,
  state: proposalStateSchema,
  ideaId: z.string().nullable(),
  ideaTitle: titleSchema,
  coreStatement: coreStatementSchema,
  reason: proposalReasonSchema,
  accountId: z.string(),
  accountName: z.string(),
  agentClientId: z.string(),
  agentName: z.string(),
  createdAt: z.iso.datetime(),
  approvedCoreStatement: coreStatementSchema.nullable(),
  rejectionReason: rejectionReasonSchema.nullable(),
  decidingAccountId: z.string().nullable(),
  decidingAccountName: z.string().nullable(),
  decidedAt: z.iso.datetime().nullable()
})

export type Proposal = z.infer<typeof proposalSchema>
