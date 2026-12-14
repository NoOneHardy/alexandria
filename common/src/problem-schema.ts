import * as z from 'zod'

export const problemSchema = z.object({
  id: z.string(),
  title: z.string(),
  statement: z.string(),
  version: z.number().int()
})

export type Problem = z.infer<typeof problemSchema>
