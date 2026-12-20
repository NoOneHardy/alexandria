import * as z from 'zod'

export const proposalStateSchema = z.enum([
  'open',
  'approved',
  'rejected',
  'stale'
])

export type ProposalState = z.infer<typeof proposalStateSchema>
