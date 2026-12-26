import * as z from 'zod'
import {createProblemSchema} from './create-problem-schema.ts'

/** A new Problem of a capture form whose adding got no answer. */
export const lostProblemSchema = z.object({
  /** Its place in the form. */
  id: z.string(),
  lostTry: createProblemSchema
})

export type LostProblem = z.infer<typeof lostProblemSchema>
