import * as z from 'zod'
import {decidedCoreStatementProposalSchema} from './decided-core-statement-proposal-schema.ts'
import {decidedMergeProposalSchema} from './decided-merge-proposal-schema.ts'

export const decidedProposalSchema = z.discriminatedUnion('kind', [
  decidedCoreStatementProposalSchema,
  decidedMergeProposalSchema
])

export type DecidedProposal = z.infer<typeof decidedProposalSchema>
