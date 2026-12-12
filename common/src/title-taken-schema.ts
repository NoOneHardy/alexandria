import * as z from 'zod'
import {problemDetailsSchema} from './problem-details-schema.ts'

export const TITLE_TAKEN_TYPE = '/problems/title-taken'

export const titleTakenSchema = problemDetailsSchema.extend({
  type: z.literal(TITLE_TAKEN_TYPE),
  ideaId: z.string()
})

export type TitleTaken = z.infer<typeof titleTakenSchema>
