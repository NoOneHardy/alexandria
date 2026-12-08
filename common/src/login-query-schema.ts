import * as z from 'zod'

export const loginQuerySchema = z.object({
  returnTo: z.string().optional()
})

export type LoginQuery = z.infer<typeof loginQuerySchema>
