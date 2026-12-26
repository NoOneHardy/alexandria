import * as z from 'zod'

/** The new Problem someone is writing while they capture an Idea, finished or not. */
export const writtenProblemSchema = z.object({
  title: z.string(),
  statement: z.string(),
  /** The new Problem of the form that this will replace, if it is being changed. */
  changedId: z.string().nullable(),
  /** Whether the person went back from it before it was finished. */
  setAside: z.boolean()
})

export type WrittenProblem = z.infer<typeof writtenProblemSchema>
