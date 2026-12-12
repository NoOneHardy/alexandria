import * as z from 'zod'
import {graduateIdeaBodySchema} from './graduate-idea-body-schema.ts'
import {ideaIdSchema} from './idea-id-schema.ts'

export const graduateIdeaSchema = ideaIdSchema.extend(
  graduateIdeaBodySchema.shape
)

export type GraduateIdea = z.infer<typeof graduateIdeaSchema>
