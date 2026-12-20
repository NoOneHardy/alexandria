import type {IncomingMessage} from 'node:http'
import {
  type NodeIncomingMessageLike,
  toNodeHandler
} from '@modelcontextprotocol/node'
import {
  type AuthInfo,
  bearerAuthChallengeResponse,
  createMcpHandler,
  getOAuthProtectedResourceMetadataUrl,
  OAuthError,
  OAuthErrorCode,
  verifyBearerToken
} from '@modelcontextprotocol/server'
import type {FastifyPluginCallback} from 'fastify'
import {z} from 'zod'
import {
  type AuthorizationServer,
  InvalidAccessTokenError,
  MCP_SCOPE
} from '../../auth/index.ts'
import type {Ideas} from '../../ideas/index.ts'
import type {Problems} from '../../problems/index.ts'
import type {Proposals} from '../../proposals/index.ts'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import {buildMcpServer} from '../build-mcp-server.ts'

const agentActorSchema = z.object({
  accountId: z.string(),
  displayName: z.string(),
  agent: z.object({clientId: z.string(), name: z.string()})
})

export const mcpRoutes: FastifyPluginCallback<{
  authorizationServer: AuthorizationServer
  ideas: Ideas
  problems: Problems
  proposals: Proposals
}> = (app, {authorizationServer, ideas, problems, proposals}, done) => {
  const resourceMetadataUrl = getOAuthProtectedResourceMetadataUrl(
    new URL(authorizationServer.protectedResourceMetadata.resource)
  )
  const verifier = {
    async verifyAccessToken(token: string): Promise<AuthInfo> {
      try {
        const {actor, scopes, expiresAt} =
          await authorizationServer.authenticateAccessToken(token)
        return {
          token,
          clientId: actor.agent.clientId,
          scopes,
          expiresAt,
          extra: {actor}
        }
      } catch (error) {
        if (error instanceof InvalidAccessTokenError) {
          throw new OAuthError(OAuthErrorCode.InvalidToken, error.message)
        }
        throw error
      }
    }
  }

  const handler = createMcpHandler(({authInfo}) =>
    buildMcpServer(readAgentActor(authInfo), {ideas, problems, proposals})
  )
  const serveMcpRequest = toNodeHandler(handler)
  app.addHook('onClose', async () => {
    await handler.close()
  })

  app.all('/mcp', async (request, reply) => {
    let auth: AuthInfo
    try {
      // The scope is checked by the authorization server, so a token without
      // it gets 401 like any other unusable token, not the SDK's 403.
      auth = await verifyBearerToken(request.headers.authorization, {
        verifier,
        resourceMetadataUrl
      })
    } catch (error) {
      const challenge = bearerAuthChallengeResponse(error, {
        requiredScopes: [MCP_SCOPE],
        resourceMetadataUrl
      })
      return reply
        .code(challenge.status)
        .headers(Object.fromEntries(challenge.headers))
        .send(await challenge.text())
    }
    reply.hijack()
    await serveMcpRequest(
      attachAuth(request.raw, auth),
      reply.raw,
      request.body
    )
    return reply
  })
  done()
}

function attachAuth(
  request: IncomingMessage,
  auth: AuthInfo
): NodeIncomingMessageLike {
  // IncomingMessage types `method` and `url` as `string | undefined`, which
  // exactOptionalPropertyTypes won't accept for the SDK's optional ones. A
  // server request always has both.
  return Object.assign(request, {
    auth,
    method: request.method ?? 'GET',
    url: request.url ?? '/'
  })
}

function readAgentActor(authInfo: AuthInfo | undefined): AgentActor {
  const actor = authInfo?.extra?.['actor']
  if (actor === undefined) {
    throw new Error('An MCP request reached the server unauthenticated')
  }
  return agentActorSchema.parse(actor)
}
