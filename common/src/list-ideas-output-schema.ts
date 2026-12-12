import * as z from 'zod'
import {ideaSchema} from './idea-schema.ts'

export const listIdeasOutputSchema = z.object({
  ideas: z.array(ideaSchema)
})

export type ListIdeasOutput = z.infer<typeof listIdeasOutputSchema>
