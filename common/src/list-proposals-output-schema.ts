import * as z from 'zod'
import {proposalSchema} from './proposal-schema.ts'

export const listProposalsOutputSchema = z.object({
  proposals: z.array(proposalSchema)
})

export type ListProposalsOutput = z.infer<typeof listProposalsOutputSchema>
