import * as z from 'zod'
import {PROBLEM_TITLE_TAKEN_TYPE} from './problem-title-taken-type.ts'
import {problemDetailsSchema} from './problem-details-schema.ts'

export const problemTitleTakenSchema = problemDetailsSchema.extend({
  type: z.literal(PROBLEM_TITLE_TAKEN_TYPE),
  problemId: z.string()
})

export type ProblemTitleTaken = z.infer<typeof problemTitleTakenSchema>
