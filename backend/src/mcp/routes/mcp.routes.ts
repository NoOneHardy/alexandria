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
import {errorCodes, type FastifyPluginCallback} from 'fastify'
import {z} from 'zod'
import {
  type AuthorizationServer,
  InvalidAccessTokenError,
  MCP_SCOPE
} from '../../auth/index.ts'
import type {Ideas} from '../../ideas/index.ts'
import type {Problems} from '../../problems/index.ts'
import type {Proposals} from '../../proposals/index.ts'
import {
  BUILDING_MODEL_MAX_BYTES,
  BUILDING_SET_MAX_BYTES,
  type BuildingSets,
  formatMebibytes
} from '../../village/index.ts'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import {buildMcpServer} from '../build-mcp-server.ts'
import {McpRequestTooLargeError} from '../errors/mcp-request-too-large.error.ts'

// Three models of the largest size in base64, which takes four bytes for three,
// and room for the rest of the call. That is more than a Custom Building Set
// may have, so that one a little too large still gets the tool's own reason.
const MCP_BODY_MAX_BYTES = 5 * BUILDING_MODEL_MAX_BYTES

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
  buildingSets: BuildingSets
}> = (
  app,
  {authorizationServer, ideas, problems, proposals, buildingSets},
  done
) => {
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
    buildMcpServer(readAgentActor(authInfo), {
      ideas,
      problems,
      proposals,
      buildingSets
    })
  )
  const serveMcpRequest = toNodeHandler(handler)
  app.addHook('onClose', async () => {
    await handler.close()
  })

  app.all(
    '/mcp',
    {
      bodyLimit: MCP_BODY_MAX_BYTES,
      errorHandler: explainTooLargeRequest,
      // Before the body is read, so that only a connected Agent can send one.
      onRequest: async (request, reply) => {
        try {
          // The scope is checked by the authorization server, so a token
          // without it gets 401 like any other unusable token, not the SDK's
          // 403.
          const auth = await verifyBearerToken(request.headers.authorization, {
            verifier,
            resourceMetadataUrl
          })
          Object.assign(request.raw, {auth})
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
      }
    },
    async (request, reply) => {
      reply.hijack()
      await serveMcpRequest(
        completeRequest(request.raw),
        reply.raw,
        request.body
      )
      return reply
    }
  )
  done()
}

function explainTooLargeRequest(error: unknown): never {
  if (error instanceof errorCodes.FST_ERR_CTP_BODY_TOO_LARGE) {
    throw new McpRequestTooLargeError(
      formatMebibytes(MCP_BODY_MAX_BYTES),
      formatMebibytes(BUILDING_SET_MAX_BYTES)
    )
  }
  throw error
}

function completeRequest(request: IncomingMessage): NodeIncomingMessageLike {
  // IncomingMessage types `method` and `url` as `string | undefined`, which
  // exactOptionalPropertyTypes won't accept for the SDK's optional ones. A
  // server request always has both.
  return Object.assign(request, {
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
