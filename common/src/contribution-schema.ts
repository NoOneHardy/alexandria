import * as z from 'zod'
import {contributionKindSchema} from './contribution-kind-schema.ts'
import {decidedProposalSchema} from './decided-proposal-schema.ts'
import {linkRelationshipSchema} from './link-relationship-schema.ts'

export const contributionSchema = z.object({
  kind: contributionKindSchema,
  body: z.string(),
  questionId: z.string().nullable(),
  assumptionId: z.string().nullable(),
  linkRelationship: linkRelationshipSchema.nullable(),
  note: z.string().nullable(),
  previousBody: z.string().nullable(),
  decidedProposal: decidedProposalSchema.nullable(),
  accountId: z.string(),
  accountName: z.string(),
  agentClientId: z.string().nullable(),
  agentName: z.string().nullable(),
  createdAt: z.iso.datetime().nullable()
})

export type Contribution = z.infer<typeof contributionSchema>
