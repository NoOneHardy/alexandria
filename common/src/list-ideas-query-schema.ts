import * as z from 'zod'
import {ideaStageSchema} from './idea-stage-schema.ts'
import {ideaTypeSchema} from './idea-type-schema.ts'

export const listIdeasQuerySchema = z.object({
  stage: ideaStageSchema.optional(),
  ideaType: ideaTypeSchema.optional(),
  problemId: z.string().optional(),
  search: z.string().trim().optional()
})

export type ListIdeasQuery = z.infer<typeof listIdeasQuerySchema>
