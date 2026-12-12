import * as z from 'zod'
import {ideaStageSchema} from './idea-stage-schema.ts'

export const listIdeasQuerySchema = z.object({
  stage: ideaStageSchema.optional(),
  search: z.string().trim().optional()
})

export type ListIdeasQuery = z.infer<typeof listIdeasQuerySchema>
