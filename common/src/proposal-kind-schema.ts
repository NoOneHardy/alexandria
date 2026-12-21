import * as z from 'zod'

export const proposalKindSchema = z.enum(['core-statement-rewrite', 'merge'])

export type ProposalKind = z.infer<typeof proposalKindSchema>
