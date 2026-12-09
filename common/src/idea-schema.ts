import * as z from 'zod'
import {contributionSchema} from './contribution-schema.ts'
import {ideaTypeSchema} from './idea-type-schema.ts'

export const ideaSchema = z.object({
  id: z.string(),
  coreStatement: z.string(),
  ideaType: ideaTypeSchema,
  stage: z.enum(['spark']).nullable(),
  version: z.number().int(),
  contributions: z.array(contributionSchema)
})

export type Idea = z.infer<typeof ideaSchema>
