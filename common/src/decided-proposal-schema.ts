import * as z from 'zod'
import {proposalSchema} from './proposal-schema.ts'

export const decidedProposalSchema = proposalSchema.pick({
  id: true,
  coreStatement: true,
  reason: true,
  agentName: true
})

export type DecidedProposal = z.infer<typeof decidedProposalSchema>
