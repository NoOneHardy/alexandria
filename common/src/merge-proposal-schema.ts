import * as z from 'zod'
import {mergeIdeasSchema} from './merge-ideas-schema.ts'
import {proposalKindSchema} from './proposal-kind-schema.ts'
import {sharedProposalSchema} from './shared-proposal-schema.ts'
import {titleSchema} from './title-schema.ts'

export const mergeProposalSchema = sharedProposalSchema.extend({
  kind: z.literal(proposalKindSchema.enum.merge),
  originals: z.array(z.object({id: z.string().nullable(), title: titleSchema})),
  title: mergeIdeasSchema.shape.title,
  ideaType: mergeIdeasSchema.shape.ideaType,
  approvedTitle: titleSchema.nullable()
})

export type MergeProposal = z.infer<typeof mergeProposalSchema>
