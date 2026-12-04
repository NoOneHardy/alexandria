import * as z from 'zod'

/** An RFC 9457 problem details body. */
export const problemDetailsSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  detail: z.string().optional(),
})

export type ProblemDetails = z.infer<typeof problemDetailsSchema>
