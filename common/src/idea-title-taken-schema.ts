import * as z from 'zod'
import {problemDetailsSchema} from './problem-details-schema.ts'
import {IDEA_TITLE_TAKEN_TYPE} from './idea-title-taken-type.ts'

export const ideaTitleTakenSchema = problemDetailsSchema.extend({
  type: z.literal(IDEA_TITLE_TAKEN_TYPE),
  ideaId: z.string()
})

export type IdeaTitleTaken = z.infer<typeof ideaTitleTakenSchema>
