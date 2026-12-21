import * as z from 'zod'
import {coreStatementSchema} from './core-statement-schema.ts'
import {proposalReasonSchema} from './proposal-reason-schema.ts'
import {proposalStateSchema} from './proposal-state-schema.ts'
import {rejectionReasonSchema} from './rejection-reason-schema.ts'

export const sharedProposalSchema = z.object({
  id: z.string(),
  state: proposalStateSchema,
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
