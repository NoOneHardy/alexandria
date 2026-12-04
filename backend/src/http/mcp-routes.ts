import type {IncomingMessage} from 'node:http'
import {
  type NodeIncomingMessageLike,
  toNodeHandler,
} from '@modelcontextprotocol/node'
import {
  type AuthInfo,
  bearerAuthChallengeResponse,
  createMcpHandler,
  getOAuthProtectedResourceMetadataUrl,
  OAuthError,
  OAuthErrorCode,
  verifyBearerToken,
} from '@modelcontextprotocol/server'
import type {FastifyInstance} from 'fastify'
import type {Actor, Agent} from '../actor.ts'
import {buildMcpServer} from '../mcp/mcp-server.ts'
import {
  type AuthorizationServer,
  InvalidAccessTokenError,
} from '../modules/auth/index.ts'

type McpActor = Actor & {agent: Agent}

/**
 * Serves `/mcp` statelessly: every request is authenticated by its bearer
 * token and gets its own MCP server acting as the token's actor.
 */
export function registerMcpRoutes(
  app: FastifyInstance,
  authorizationServer: AuthorizationServer,
): void {
  const resourceMetadataUrl = getOAuthProtectedResourceMetadataUrl(
    new URL(authorizationServer.protectedResourceMetadata.resource),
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
          extra: {actor},
        }
      } catch (error) {
        if (error instanceof InvalidAccessTokenError) {
          throw new OAuthError(OAuthErrorCode.InvalidToken, error.message)
        }
        throw error
      }
    },
  }

  const handler = createMcpHandler(({authInfo}) =>
    buildMcpServer(actorOf(authInfo)),
  )
  const handle = toNodeHandler(handler)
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
        resourceMetadataUrl,
      })
    } catch (error) {
      const challenge = bearerAuthChallengeResponse(error, {
        requiredScopes: ['mcp'],
        resourceMetadataUrl,
      })
      return reply
        .code(challenge.status)
        .headers(Object.fromEntries(challenge.headers))
        .send(await challenge.text())
    }
    reply.hijack()
    await handle(withAuth(request.raw, auth), reply.raw, request.body)
    return reply
  })
}

function withAuth(
  request: IncomingMessage,
  auth: AuthInfo,
): NodeIncomingMessageLike {
  // IncomingMessage types `method` as `string | undefined`, which
  // exactOptionalPropertyTypes won't accept for the SDK's optional `method`.
  return Object.assign(request, {auth}) as NodeIncomingMessageLike
}

function actorOf(authInfo: AuthInfo | undefined): McpActor {
  const actor = authInfo?.extra?.['actor']
  if (actor === undefined) {
    throw new Error('An MCP request reached the server unauthenticated')
  }
  return actor as McpActor
}
