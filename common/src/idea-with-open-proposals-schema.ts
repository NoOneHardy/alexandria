import * as z from 'zod'
import {ideaSchema} from './idea-schema.ts'
import {proposalSchema} from './proposal-schema.ts'

export const ideaWithOpenProposalsSchema = ideaSchema.extend({
  openProposals: z.array(proposalSchema)
})

export type IdeaWithOpenProposals = z.infer<typeof ideaWithOpenProposalsSchema>
