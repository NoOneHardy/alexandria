import * as z from 'zod'
import {problemSchema} from './problem-schema.ts'

/** A Problem chosen for a new Idea, before that Idea is captured. */
export const chosenProblemSchema = problemSchema
  .pick({title: true, statement: true})
  .extend({
    /** While the Problem is new, it stands only for its place in the form. */
    id: z.string(),
    /**
     * A new one is saved together with the Idea. It is `added` once it is
     * saved, which it stays when capturing the Idea fails.
     */
    status: z.enum(['existing', 'new', 'added'])
  })

export type ChosenProblem = z.infer<typeof chosenProblemSchema>
