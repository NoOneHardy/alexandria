import type {ProtectedResourceMetadata} from '@alexandria/common/protected-resource-metadata-schema'
import type {FastifyPluginCallback} from 'fastify'
import type {AuthorizationServer} from '../models/authorization-server.ts'

export const oauthRoutes: FastifyPluginCallback<{
  authorizationServer: AuthorizationServer
}> = (app, {authorizationServer}, done) => {
  for (const url of [
    '/.well-known/oauth-protected-resource',
    '/.well-known/oauth-protected-resource/mcp'
  ]) {
    app.get(
      url,
      (): ProtectedResourceMetadata =>
        authorizationServer.protectedResourceMetadata
    )
  }
  done()
}
