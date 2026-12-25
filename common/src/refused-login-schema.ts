import * as z from 'zod'

export const refusedLoginSchema = z.object({
  login: z.string(),
  githubId: z.string()
})

export type RefusedLogin = z.infer<typeof refusedLoginSchema>
