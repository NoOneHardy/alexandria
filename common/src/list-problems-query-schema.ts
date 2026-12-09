import * as z from 'zod'

export const listProblemsQuerySchema = z.object({
  search: z.string().trim().optional()
})

export type ListProblemsQuery = z.infer<typeof listProblemsQuerySchema>
