import * as z from 'zod'
import {mergeProposalSchema} from './merge-proposal-schema.ts'
import {titleSchema} from './title-schema.ts'

export const decidedMergeProposalSchema = mergeProposalSchema
  .pick({
    kind: true,
    id: true,
    title: true,
    coreStatement: true,
    ideaType: true,
    reason: true,
    agentName: true,
    approvedTitle: true,
    approvedCoreStatement: true
  })
  .extend({originalTitles: z.array(titleSchema)})

export type DecidedMergeProposal = z.infer<typeof decidedMergeProposalSchema>
