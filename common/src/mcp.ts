import * as z from 'zod'

/** What the `whoami` MCP tool returns: who the connection acts as. */
export const whoamiOutputSchema = z.object({
  account: z.object({
    id: z.string(),
    displayName: z.string(),
  }),
  agent: z.object({
    clientId: z.string(),
    /** The name the Agent registered with, or "Unnamed agent". */
    name: z.string(),
  }),
})

export type WhoamiOutput = z.infer<typeof whoamiOutputSchema>
