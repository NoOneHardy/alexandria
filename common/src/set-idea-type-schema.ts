import * as z from 'zod'
import {ideaIdSchema} from './idea-id-schema.ts'
import {setIdeaTypeBodySchema} from './set-idea-type-body-schema.ts'

export const setIdeaTypeSchema = ideaIdSchema.extend(
  setIdeaTypeBodySchema.shape
)

export type SetIdeaType = z.infer<typeof setIdeaTypeSchema>
