import * as z from 'zod'
import {createProblemSchema} from './create-problem-schema.ts'

/** What the browser keeps of an open form for a new Problem while the person logs in again. */
export const keptProblemSchema = z.object({
  /** What was typed, finished or not. */
  draft: z.object({title: z.string(), statement: z.string()}),
  /** Whether the end of the session kept the Problem from being added. */
  interrupted: z.boolean(),
  /** A try whose answer was lost, so that nobody knows whether it was saved. */
  lostTry: createProblemSchema.nullable()
})

export type KeptProblem = z.infer<typeof keptProblemSchema>
