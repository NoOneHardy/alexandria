import * as z from 'zod'
import {problemDetailsSchema} from './problem-details-schema.ts'
import {TITLE_TAKEN_TYPE} from './title-taken-type.ts'

export const titleTakenSchema = problemDetailsSchema.extend({
  type: z.literal(TITLE_TAKEN_TYPE),
  ideaId: z.string()
})

export type TitleTaken = z.infer<typeof titleTakenSchema>
