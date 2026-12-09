import * as z from 'zod'

export const questionSchema = z.object({
  id: z.string(),
  text: z.string(),
  blocking: z.boolean(),
  answer: z.string().nullable()
})

export type Question = z.infer<typeof questionSchema>
