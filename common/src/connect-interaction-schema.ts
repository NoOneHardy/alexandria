import * as z from 'zod'

/** What the connect page at `/connect/<uid>` has to do next. */
export const connectInteractionSchema = z.discriminatedUnion('prompt', [
  z.object({prompt: z.literal('login')}),
  z.object({
    prompt: z.literal('consent'),
    /** The Agent's registered name, as its Contributions will carry it. */
    agentName: z.string(),
    redirectHost: z.string()
  })
])

export type ConnectInteraction = z.infer<typeof connectInteractionSchema>
