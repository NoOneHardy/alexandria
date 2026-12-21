import type * as z from 'zod'
import {coreStatementProposalSchema} from './core-statement-proposal-schema.ts'

export const decidedCoreStatementProposalSchema =
  coreStatementProposalSchema.pick({
    kind: true,
    id: true,
    coreStatement: true,
    reason: true,
    agentName: true
  })

export type DecidedCoreStatementProposal = z.infer<
  typeof decidedCoreStatementProposalSchema
>
