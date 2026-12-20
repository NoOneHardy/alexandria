import * as z from 'zod'

export const proposalKindSchema = z.enum(['core-statement-rewrite'])

export type ProposalKind = z.infer<typeof proposalKindSchema>
