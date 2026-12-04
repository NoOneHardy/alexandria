import {connectRedirectSchema} from '@alexandria/common/oauth'
import {
  Client,
  StreamableHTTPClientTransport,
} from '@modelcontextprotocol/client'
import BetterSqlite3 from 'better-sqlite3'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {
  authorizationRequest,
  createBrowser,
  exchangeCode,
  type RegisteredClient,
  registerClient,
} from './test-browser.ts'
import {location} from './test-app.ts'

const origin = 'http://localhost:8080'

interface AgentConnection {
  /** The Agent's metadata at registration; `client_name` names it. */
  metadata?: Record<string, unknown>
  /** The GitHub ID the person logs in with. */
  accountId?: string
  displayName?: string
  /** Overrides of the authorization request's parameters. */
  authorization?: Record<string, string>
}

export interface ConnectedAgent {
  client: RegisteredClient
  accessToken: string
  refreshToken: string
  /** The scope the token endpoint said the access token carries. */
  scope: string
}

/**
 * Registers an Agent and walks its authorization as a person on the web would:
 * logs in through the fake provider, allows the Agent and exchanges the code.
 */
export async function connectAgent(
  app: FastifyInstance,
  {
    metadata = {client_name: 'Claude'},
    accountId = '1',
    displayName = 'Ada',
    authorization = {},
  }: AgentConnection = {},
): Promise<ConnectedAgent> {
  const registration = await registerClient(app, {
    redirect_uris: ['https://claude.ai/api/mcp/auth_callback'],
    ...metadata,
  })
  const client = registration.json<RegisteredClient>()
  const browser = createBrowser(app)
  const loginStart = await browser.request('/api/auth/login')
  const fakePage = new URL(location(loginStart))
  await browser.request(fakePage.href)
  await browser.request(
    `/api/auth/callback?${new URLSearchParams({
      state: fakePage.searchParams.get('state') ?? '',
      id: accountId,
      name: displayName,
    }).toString()}`,
  )

  const request = authorizationRequest(client, authorization)
  const leavesTheApp = (url: URL) =>
    url.origin !== origin || url.pathname.startsWith('/connect/')
  let next = await browser.follow(
    await browser.request(request.url),
    leavesTheApp,
  )
  while (next.pathname.startsWith('/connect/')) {
    const interaction = await browser.request(
      `${next.pathname}/api/interaction`,
    )
    const answer =
      interaction.json<{prompt: string}>().prompt === 'login'
        ? await browser.request(`${next.pathname}/api/login`, {method: 'POST'})
        : await browser.request(`${next.pathname}/api/consent`, {
            method: 'POST',
            json: {decision: 'allow'},
          })
    const {redirectTo} = connectRedirectSchema.parse(answer.json())
    next = await browser.follow(await browser.request(redirectTo), leavesTheApp)
  }
  const token = await exchangeCode(
    app,
    client,
    next.searchParams.get('code') ?? '',
    request.codeVerifier,
  )
  if (token.statusCode !== 200) {
    throw new Error(`The token endpoint answered ${token.body}`)
  }
  const {access_token, refresh_token, scope} = token.json<{
    access_token: string
    refresh_token: string
    scope?: string
  }>()
  return {
    client,
    accessToken: access_token,
    refreshToken: refresh_token,
    scope: scope ?? '',
  }
}

/** An MCP SDK client connected to the app's `/mcp` through inject. */
export async function connectMcpClient(
  app: FastifyInstance,
  accessToken: string | undefined,
): Promise<Client> {
  const transport = new StreamableHTTPClientTransport(
    new URL(`${origin}/mcp`),
    {
      ...(accessToken === undefined
        ? {}
        : {authProvider: {token: () => Promise.resolve(accessToken)}}),
      fetch: async (url, init) => {
        const request = new Request(url, init)
        const target = new URL(request.url)
        const response = await app.inject({
          method: request.method as 'POST',
          url: target.pathname + target.search,
          headers: Object.fromEntries(request.headers),
          ...(request.body === null
            ? {}
            : {payload: Buffer.from(await request.arrayBuffer())}),
        })
        return toWebResponse(response)
      },
    },
  )
  const client = new Client({name: 'test-agent', version: '1.0.0'})
  await client.connect(transport)
  return client
}

/** A raw `tools/list` call to `/mcp`, for asserting on the HTTP response. */
export function listToolsOverHttp(
  app: FastifyInstance,
  authorization?: string,
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: '/mcp',
    headers: {
      accept: 'application/json, text/event-stream',
      'content-type': 'application/json',
      ...(authorization === undefined ? {} : {authorization}),
    },
    payload: {jsonrpc: '2.0', id: 1, method: 'tools/list'},
  })
}

function toWebResponse(response: LightMyRequestResponse): Response {
  const headers = new Headers()
  for (const [name, value] of Object.entries(response.headers)) {
    if (value !== undefined) {
      headers.set(name, Array.isArray(value) ? value.join(', ') : String(value))
    }
  }
  const hasBody = ![202, 204].includes(response.statusCode)
  return new Response(hasBody ? new Uint8Array(response.rawPayload) : null, {
    status: response.statusCode,
    headers,
  })
}

/**
 * Rewrites the scope of a stored access token. The authorization server never
 * issues a token without the `mcp` scope, so a test needing one forges it, as
 * a store shared with another resource server might hold it.
 */
export function forgeAccessTokenScope(
  databasePath: string,
  accessToken: string,
  scope: string,
): void {
  const db = new BetterSqlite3(databasePath)
  try {
    db.prepare(
      `update oidc_models set payload = json_set(payload, '$.scope', ?)
       where model = 'AccessToken' and id = ?`,
    ).run(scope, accessToken)
  } finally {
    db.close()
  }
}
