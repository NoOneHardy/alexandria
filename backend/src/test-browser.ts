import {createHash, randomBytes} from 'node:crypto'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {location} from './test-app.ts'

const origin = 'http://localhost:8080'

interface StoredCookie {
  value: string
  path: string
}

interface BrowserRequest {
  method?: 'GET' | 'POST'
  json?: unknown
  form?: Record<string, string>
}

/**
 * A browser driving the app through inject: it keeps cookies by name and path
 * and sends each request the cookies whose path covers it.
 */
export interface Browser {
  request(
    url: string,
    request?: BrowserRequest,
  ): Promise<LightMyRequestResponse>
  /** Follows redirects inside the app until one leaves for `stopAt`. */
  follow(
    response: LightMyRequestResponse,
    stopAt: (url: URL) => boolean,
  ): Promise<URL>
}

export function createBrowser(app: FastifyInstance): Browser {
  const jar = new Map<string, StoredCookie>()

  function cookieHeader(pathname: string): string {
    return [...jar]
      .filter(([, {path}]) => pathname.startsWith(path))
      .map(([name, {value}]) => `${name}=${value}`)
      .join('; ')
  }

  async function request(
    url: string,
    {method = 'GET', json, form}: BrowserRequest = {},
  ): Promise<LightMyRequestResponse> {
    const target = new URL(url, origin)
    if (target.origin !== origin) {
      throw new Error(`The browser left the app for ${target.href}`)
    }
    const response = await app.inject({
      method,
      url: target.pathname + target.search,
      headers: {
        cookie: cookieHeader(target.pathname),
        ...(form === undefined
          ? {}
          : {'content-type': 'application/x-www-form-urlencoded'}),
      },
      ...(json === undefined ? {} : {payload: json as object}),
      ...(form === undefined
        ? {}
        : {payload: new URLSearchParams(form).toString()}),
    })
    for (const cookie of response.cookies as {
      name: string
      value: string
      path?: string
      expires?: Date
      maxAge?: number
    }[]) {
      const expired =
        cookie.value === '' ||
        cookie.maxAge === 0 ||
        (cookie.expires !== undefined && cookie.expires.getTime() <= Date.now())
      if (expired) {
        jar.delete(cookie.name)
      } else {
        jar.set(cookie.name, {value: cookie.value, path: cookie.path ?? '/'})
      }
    }
    return response
  }

  return {
    request,
    async follow(response, stopAt) {
      let current = response
      for (let hops = 0; hops < 10; hops++) {
        const autoSubmitted = /<form method="post" action="([^"]+)">/.exec(
          current.body,
        )
        if (current.statusCode === 200 && autoSubmitted?.[1] !== undefined) {
          current = await request(autoSubmitted[1], {
            method: 'POST',
            form: hiddenInputs(current.body),
          })
          continue
        }
        const next = new URL(location(current), origin)
        if (stopAt(next)) {
          return next
        }
        current = await request(next.href)
      }
      throw new Error('Too many redirects')
    },
  }
}

function hiddenInputs(html: string): Record<string, string> {
  return Object.fromEntries(
    [
      ...html.matchAll(/<input type="hidden" name="([^"]+)" value="([^"]*)"/g),
    ].map(([, name = '', value = '']) => [name, value]),
  )
}

export interface RegisteredClient {
  client_id: string
  redirect_uris: string[]
  client_name?: string
  grant_types: string[]
}

export async function registerClient(
  app: FastifyInstance,
  metadata: Record<string, unknown>,
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: '/oauth/register',
    payload: {token_endpoint_auth_method: 'none', ...metadata},
  })
}

export interface AuthorizationRequest {
  url: string
  codeVerifier: string
}

/** An authorization request with PKCE S256, as an MCP client sends it. */
export function authorizationRequest(
  client: RegisteredClient,
  parameters: Record<string, string> = {},
): AuthorizationRequest {
  const codeVerifier = randomBytes(32).toString('base64url')
  const query = new URLSearchParams({
    client_id: client.client_id,
    response_type: 'code',
    redirect_uri: client.redirect_uris[0] ?? '',
    scope: 'mcp',
    state: 'client-state',
    code_challenge: createHash('sha256')
      .update(codeVerifier)
      .digest('base64url'),
    code_challenge_method: 'S256',
    resource: `${origin}/mcp`,
    ...parameters,
  })
  return {url: `/oauth/authorize?${query.toString()}`, codeVerifier}
}

export async function exchangeCode(
  app: FastifyInstance,
  client: RegisteredClient,
  code: string,
  codeVerifier: string,
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: '/oauth/token',
    headers: {'content-type': 'application/x-www-form-urlencoded'},
    payload: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: client.redirect_uris[0] ?? '',
      code_verifier: codeVerifier,
      client_id: client.client_id,
    }).toString(),
  })
}

export async function refreshTokens(
  app: FastifyInstance,
  client: RegisteredClient,
  refreshToken: string,
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: '/oauth/token',
    headers: {'content-type': 'application/x-www-form-urlencoded'},
    payload: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: client.client_id,
    }).toString(),
  })
}

export async function revokeToken(
  app: FastifyInstance,
  client: RegisteredClient,
  token: string,
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: '/oauth/revoke',
    headers: {'content-type': 'application/x-www-form-urlencoded'},
    payload: new URLSearchParams({
      token,
      client_id: client.client_id,
    }).toString(),
  })
}
