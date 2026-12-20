import * as z from 'zod'
import {proposalStateSchema} from './proposal-state-schema.ts'

export const listProposalsQuerySchema = z.object({
  state: proposalStateSchema.optional()
})

export type ListProposalsQuery = z.infer<typeof listProposalsQuerySchema>
