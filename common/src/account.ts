import * as z from 'zod'

export const accountSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().nullable(),
})

export type Account = z.infer<typeof accountSchema>
