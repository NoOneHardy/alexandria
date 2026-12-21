import * as z from 'zod'
import {coreStatementProposalSchema} from './core-statement-proposal-schema.ts'
import {mergeProposalSchema} from './merge-proposal-schema.ts'

export const proposalSchema = z.discriminatedUnion('kind', [
  coreStatementProposalSchema,
  mergeProposalSchema
])

export type Proposal = z.infer<typeof proposalSchema>
