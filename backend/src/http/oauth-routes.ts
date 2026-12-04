import middie from '@fastify/middie'
import type {ProtectedResourceMetadata} from '@alexandria/common/oauth'
import type {FastifyInstance} from 'fastify'
import type {AuthorizationServer} from '../modules/auth/index.ts'

/**
 * Mounts `oidc-provider` for `/oauth/*` and its metadata, and serves the
 * protected resource metadata of `/mcp`.
 */
export function registerOauthRoutes(
  app: FastifyInstance,
  authorizationServer: AuthorizationServer,
): void {
  // Mounted without a prefix: middie strips a mount prefix from the URL, which
  // would put the metadata under /.well-known out of reach.
  void app.register(middie).after(() => {
    app.use((req, res, next) => {
      if (!authorizationServer.handle({req, res})) {
        next()
      }
    })
  })

  for (const url of [
    '/.well-known/oauth-protected-resource',
    '/.well-known/oauth-protected-resource/mcp',
  ]) {
    app.get(
      url,
      (): ProtectedResourceMetadata =>
        authorizationServer.protectedResourceMetadata,
    )
  }
}
