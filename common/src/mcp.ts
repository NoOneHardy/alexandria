import * as z from 'zod'

export const whoamiOutputSchema = z.object({
  account: z.object({
    id: z.string(),
    displayName: z.string()
  }),
  agent: z.object({
    clientId: z.string(),
    name: z.string()
  })
})

export type WhoamiOutput = z.infer<typeof whoamiOutputSchema>
