import * as z from 'zod'

export const protectedResourceMetadataSchema = z.object({
  resource: z.url(),
  authorization_servers: z.array(z.url()),
  scopes_supported: z.array(z.string()),
  bearer_methods_supported: z.array(z.string())
})

export type ProtectedResourceMetadata = z.infer<
  typeof protectedResourceMetadataSchema
>
