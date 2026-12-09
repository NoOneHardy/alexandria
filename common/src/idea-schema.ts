import * as z from 'zod'
import {contributionSchema} from './contribution-schema.ts'
import {ideaTypeSchema} from './idea-type-schema.ts'
import {problemSchema} from './problem-schema.ts'

export const ideaSchema = z.object({
  id: z.string(),
  coreStatement: z.string(),
  ideaType: ideaTypeSchema,
  stage: z.enum(['spark']).nullable(),
  version: z.number().int(),
  problems: z.array(problemSchema.pick({id: true, statement: true})),
  contributions: z.array(contributionSchema)
})

export type Idea = z.infer<typeof ideaSchema>
