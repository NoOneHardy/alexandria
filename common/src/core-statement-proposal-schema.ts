import * as z from 'zod'
import {proposalKindSchema} from './proposal-kind-schema.ts'
import {sharedProposalSchema} from './shared-proposal-schema.ts'
import {titleSchema} from './title-schema.ts'

export const coreStatementProposalSchema = sharedProposalSchema.extend({
  kind: z.literal(proposalKindSchema.enum['core-statement-rewrite']),
  ideaId: z.string().nullable(),
  ideaTitle: titleSchema
})

export type CoreStatementProposal = z.infer<typeof coreStatementProposalSchema>
