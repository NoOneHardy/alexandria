import * as z from 'zod'

/** RFC 9728 metadata describing the `/mcp` endpoint. */
export const protectedResourceMetadataSchema = z.object({
  resource: z.url(),
  authorization_servers: z.array(z.url()),
  scopes_supported: z.array(z.string()),
  bearer_methods_supported: z.array(z.string())
})

export type ProtectedResourceMetadata = z.infer<
  typeof protectedResourceMetadataSchema
>

/** What the connect page at `/connect/<uid>` has to do next. */
export const connectInteractionSchema = z.discriminatedUnion('prompt', [
  z.object({prompt: z.literal('login')}),
  z.object({
    prompt: z.literal('consent'),
    /** The Agent's registered name, as its Contributions will carry it. */
    agentName: z.string(),
    /** The host the Agent's redirect URI sends the person back to. */
    redirectHost: z.string()
  })
])

export type ConnectInteraction = z.infer<typeof connectInteractionSchema>

export const consentChoiceSchema = z.enum(['allow', 'deny'])

export type ConsentChoice = z.infer<typeof consentChoiceSchema>

export const consentDecisionSchema = z.object({
  decision: consentChoiceSchema
})

/** Where the browser goes next to continue the authorization. */
export const connectRedirectSchema = z.object({
  redirectTo: z.string()
})

export type ConnectRedirect = z.infer<typeof connectRedirectSchema>
