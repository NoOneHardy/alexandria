import * as z from 'zod'

export const connectRedirectSchema = z.object({
  redirectTo: z.string()
})

export type ConnectRedirect = z.infer<typeof connectRedirectSchema>
