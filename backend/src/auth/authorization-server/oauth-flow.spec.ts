import {mkdtempSync, readdirSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {
  type ConnectInteraction,
  connectInteractionSchema
} from '@alexandria/common/connect-interaction-schema'
import {connectRedirectSchema} from '@alexandria/common/connect-redirect-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {
  type Browser,
  createBrowser
} from '../../shared/testing/create-browser.ts'
import {TEST_ORIGIN} from '../../shared/testing/test-origin.ts'
import {authorizationRequest} from './testing/authorization-request.ts'
import {exchangeCode} from './testing/exchange-code.ts'
import {registerClient} from './testing/register-client.ts'
import type {RegisteredClient} from './testing/registered-client.ts'

const claudeCallback = 'https://claude.ai/api/mcp/auth_callback'

let app: FastifyInstance

afterEach(async () => {
  vi.useRealTimers()
  await app.close()
})

async function register(
  metadata: Record<string, unknown> = {
    client_name: 'Claude',
    redirect_uris: [claudeCallback]
  }
): Promise<RegisteredClient> {
  const response = await registerClient(app, metadata)
  expect(response.statusCode).toBe(201)
  return response.json()
}

async function logInOnTheWeb(
  browser: Browser,
  id = '1',
  name = 'Ada'
): Promise<void> {
  await submitFakeLogin(
    browser,
    await startWebLogin(browser, '/api/auth/login'),
    id,
    name
  )
}

async function startWebLogin(browser: Browser, loginUrl: string): Promise<URL> {
  const start = await browser.request(loginUrl)
  return new URL(start.headers.location ?? '')
}

async function submitFakeLogin(
  browser: Browser,
  fakePage: URL,
  id: string,
  name = ''
) {
  const page = await browser.request(fakePage.href)
  expect(page.statusCode).toBe(200)
  return browser.request(
    `/api/auth/callback?${new URLSearchParams({
      state: fakePage.searchParams.get('state') ?? '',
      id,
      name
    }).toString()}`
  )
}

interface Connection {
  prompts: ConnectInteraction[]
  leftFor: URL
}

const leavesTheApp = (url: URL) =>
  url.origin !== TEST_ORIGIN || url.pathname.startsWith('/connect/')

async function connect(
  browser: Browser,
  authorizationUrl: string,
  {
    decision = 'allow',
    fakeLogin
  }: {decision?: 'allow' | 'deny'; fakeLogin?: string} = {}
): Promise<Connection> {
  const prompts: ConnectInteraction[] = []
  let next = await browser.follow(
    await browser.request(authorizationUrl),
    leavesTheApp
  )
  while (next.pathname.startsWith('/connect/')) {
    const interaction = await browser.request(
      `${next.pathname}/api/interaction`
    )
    expect(interaction.statusCode).toBe(200)
    const prompt = connectInteractionSchema.parse(interaction.json())
    prompts.push(prompt)
    const answer =
      prompt.prompt === 'login'
        ? await browser.request(`${next.pathname}/api/login`, {method: 'POST'})
        : await browser.request(`${next.pathname}/api/consent`, {
            method: 'POST',
            json: {decision}
          })
    expect(answer.statusCode).toBe(200)
    const redirect = new URL(
      connectRedirectSchema.parse(answer.json()).redirectTo,
      TEST_ORIGIN
    )
    if (redirect.pathname === '/api/auth/login') {
      if (fakeLogin === undefined) {
        throw new Error('The flow asked for an upstream login')
      }
      next = await browser.follow(
        await submitFakeLogin(
          browser,
          await startWebLogin(browser, redirect.href),
          fakeLogin
        ),
        leavesTheApp
      )
      continue
    }
    next = await browser.follow(
      await browser.request(redirect.href),
      leavesTheApp
    )
  }
  return {prompts, leftFor: next}
}

function codeFrom({leftFor}: Connection): string {
  expect(leftFor.origin + leftFor.pathname).toBe(claudeCallback)
  expect(leftFor.searchParams.get('state')).toBe('client-state')
  return leftFor.searchParams.get('code') ?? ''
}

describe('dynamic client registration', () => {
  it('registers a client without a name and gives it refresh tokens', async () => {
    app = buildTestApp()

    const response = await registerClient(app, {
      redirect_uris: ['http://localhost:33418/callback'],
      grant_types: ['authorization_code']
    })

    expect(response.statusCode).toBe(201)
    const client = response.json<RegisteredClient>()
    expect(client.client_id).toEqual(expect.any(String))
    expect(client).not.toHaveProperty('client_name')
    expect(client.grant_types).toEqual(['authorization_code', 'refresh_token'])
  })

  describe('is rate-limited per client IP behind the proxy', () => {
    const registerFrom = (ip: string, url = '/oauth/register') =>
      app.inject({
        method: 'POST',
        url,
        headers: {'x-forwarded-for': ip},
        payload: {
          token_endpoint_auth_method: 'none',
          redirect_uris: [claudeCallback]
        }
      })

    async function exhaustTheLimit(ip: string) {
      const responses = []
      for (let attempt = 0; attempt < 31; attempt++) {
        responses.push(await registerFrom(ip))
      }
      return responses
    }

    it('allows 30 registrations an hour from one IP', async () => {
      vi.useFakeTimers({toFake: ['Date']})
      app = buildTestApp()

      const responses = await exhaustTheLimit('203.0.113.1')
      vi.advanceTimersByTime(60 * 60 * 1000)
      const nextHour = await registerFrom('203.0.113.1')

      const limited = responses.pop()
      expect(responses.map(({statusCode}) => statusCode)).toEqual(
        Array(30).fill(201)
      )
      expect(limited?.statusCode).toBe(429)
      expect(limited?.headers['retry-after']).toBe('3600')
      expect(limited?.json()).toMatchObject({status: 429})
      expect(nextHour.statusCode).toBe(201)
    })

    it('limits neither other IPs nor other endpoints', async () => {
      app = buildTestApp()
      await exhaustTheLimit('203.0.113.1')

      const otherIp = await registerFrom('203.0.113.2')
      const metadata = await app.inject({
        method: 'GET',
        url: '/.well-known/oauth-authorization-server',
        headers: {'x-forwarded-for': '203.0.113.1'}
      })

      expect(otherIp.statusCode).toBe(201)
      expect(metadata.statusCode).toBe(200)
    })

    it('cannot be bypassed with a query string', async () => {
      app = buildTestApp()
      await exhaustTheLimit('203.0.113.1')

      const withQuery = await registerFrom(
        '203.0.113.1',
        '/oauth/register?bypass'
      )

      expect(withQuery.statusCode).toBe(429)
    })
  })
})

describe('authorizing an MCP client', () => {
  it('logs in with the web session, asks consent and issues an access token', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const request = authorizationRequest(client)

    const connection = await connect(browser, request.url)
    const token = await exchangeCode(
      app,
      client,
      codeFrom(connection),
      request.codeVerifier
    )

    expect(connection.prompts).toEqual([
      {prompt: 'login'},
      {prompt: 'consent', agentName: 'Claude', redirectHost: 'claude.ai'}
    ])
    expect(token.statusCode).toBe(200)
    const {access_token, refresh_token, ...rest} =
      token.json<Record<string, unknown>>()
    expect(rest).toEqual({token_type: 'Bearer', expires_in: 3600, scope: 'mcp'})
    // Opaque, not a JWT.
    expect(access_token).toMatch(/^[\w-]{40,}$/)
    expect(refresh_token).toMatch(/^[\w-]{40,}$/)
  })

  it('logs in through the upstream provider without a web session and resumes', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    const request = authorizationRequest(client)

    const connection = await connect(browser, request.url, {fakeLogin: '1'})

    expect(connection.prompts.map(({prompt}) => prompt)).toEqual([
      'login',
      'login',
      'consent'
    ])
    expect(
      (
        await exchangeCode(
          app,
          client,
          codeFrom(connection),
          request.codeVerifier
        )
      ).statusCode
    ).toBe(200)
  })

  it('stores the authorization code and tokens only as hashes', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'alexandria-'))
    const DATABASE_PATH = join(directory, 'alexandria.db')
    try {
      app = buildTestApp({DATABASE_PATH})
      const client = await register()
      const browser = createBrowser(app)
      await logInOnTheWeb(browser)
      const request = authorizationRequest(client)
      const code = codeFrom(await connect(browser, request.url))
      const {access_token, refresh_token} = (
        await exchangeCode(app, client, code, request.codeVerifier)
      ).json<{access_token: string; refresh_token: string}>()
      await app.close()

      const stored = readdirSync(directory)
        .map((file) => readFileSync(join(directory, file), 'latin1'))
        .join('')

      for (const secret of [code, access_token, refresh_token]) {
        expect(secret).not.toBe('')
        expect(stored.includes(secret)).toBe(false)
      }
    } finally {
      await app.close()
      rmSync(directory, {recursive: true, force: true})
    }
  })

  it('names a client registered without a name an unnamed agent', async () => {
    app = buildTestApp()
    const client = await register({
      redirect_uris: ['http://127.0.0.1:33418/callback']
    })
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)

    const {prompts} = await connect(browser, authorizationRequest(client).url)

    expect(prompts).toContainEqual({
      prompt: 'consent',
      agentName: 'Unnamed agent',
      redirectHost: '127.0.0.1:33418'
    })
  })

  it('sends a disallowed account to the not allowed page', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1'})
    const client = await register()
    const browser = createBrowser(app)
    const first = await browser.follow(
      await browser.request(authorizationRequest(client).url),
      leavesTheApp
    )
    const login = await browser.request(`${first.pathname}/api/login`, {
      method: 'POST'
    })
    const fakePage = await startWebLogin(
      browser,
      connectRedirectSchema.parse(login.json()).redirectTo
    )

    const callback = await submitFakeLogin(browser, fakePage, '2')
    const stillLogin = await browser.request(`${first.pathname}/api/login`, {
      method: 'POST'
    })

    expect(callback.headers.location).toBe('/not-allowed')
    expect(connectRedirectSchema.parse(stillLogin.json()).redirectTo).toMatch(
      /^\/api\/auth\/login\?/
    )
  })

  it('remembers consent per client and Account', async () => {
    app = buildTestApp()
    const client = await register()
    await connect(createBrowser(app), authorizationRequest(client).url, {
      fakeLogin: '1'
    })

    const laterBrowser = createBrowser(app)
    await logInOnTheWeb(laterBrowser)
    const later = await connect(laterBrowser, authorizationRequest(client).url)

    expect(later.prompts).toEqual([{prompt: 'login'}])
    expect(codeFrom(later)).not.toBe('')
  })

  it('asks consent again for another Account logged in to the same browser', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1,2'})
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser, '1')
    await connect(browser, authorizationRequest(client).url)

    await browser.request('/api/auth/logout', {method: 'POST'})
    await logInOnTheWeb(browser, '2')
    const second = await connect(browser, authorizationRequest(client).url)

    expect(second.prompts.map(({prompt}) => prompt)).toEqual([
      'login',
      'consent'
    ])
    expect(codeFrom(second)).not.toBe('')
  })

  it('ends the flow with an error to the client when the person denies', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)

    const {leftFor} = await connect(browser, authorizationRequest(client).url, {
      decision: 'deny'
    })

    expect(leftFor.origin + leftFor.pathname).toBe(claudeCallback)
    expect(leftFor.searchParams.get('error')).toBe('access_denied')
    expect(leftFor.searchParams.get('code')).toBeNull()
  })

  it('ignores a consent decision sent without the interaction cookie', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const first = await browser.follow(
      await browser.request(authorizationRequest(client).url),
      leavesTheApp
    )
    const login = await browser.request(`${first.pathname}/api/login`, {
      method: 'POST'
    })
    const consentPage = await browser.follow(
      await browser.request(
        connectRedirectSchema.parse(login.json()).redirectTo
      ),
      leavesTheApp
    )

    const forged = await app.inject({
      method: 'POST',
      url: `${consentPage.pathname}/api/consent`,
      payload: {decision: 'allow'}
    })
    const stillAsking = await browser.request(
      `${consentPage.pathname}/api/interaction`
    )

    expect(forged.statusCode).toBe(400)
    expect(forged.headers['content-type']).toMatch(
      /^application\/problem\+json/
    )
    expect(stillAsking.json()).toMatchObject({prompt: 'consent'})
  })

  it('refuses an interaction cookie meant for another interaction', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    const first = await browser.follow(
      await browser.request(authorizationRequest(client).url),
      leavesTheApp
    )

    const response = await browser.request(`/connect/other-uid/api/interaction`)
    const [, uid] = /^\/connect\/([^/]+)$/.exec(first.pathname) ?? []

    expect(uid).toEqual(expect.any(String))
    expect(response.statusCode).toBe(400)
  })
})

describe('the authorization request', () => {
  async function authorizeError(
    parameters: Record<string, string>
  ): Promise<URL> {
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const {leftFor} = await connect(
      browser,
      authorizationRequest(client, parameters).url
    )
    return leftFor
  }

  it('requires PKCE', async () => {
    app = buildTestApp()

    const leftFor = await authorizeError({
      code_challenge: '',
      code_challenge_method: ''
    })

    expect(leftFor.searchParams.get('error')).toBe('invalid_request')
  })

  it('refuses the plain PKCE method', async () => {
    app = buildTestApp()

    const leftFor = await authorizeError({code_challenge_method: 'plain'})

    expect(leftFor.searchParams.get('error')).toBe('invalid_request')
  })

  it('refuses the openid scope, so no ID token is ever issued', async () => {
    app = buildTestApp()

    const leftFor = await authorizeError({scope: 'openid mcp'})

    expect(leftFor.searchParams.get('error')).toBe('invalid_scope')
  })

  it('refuses any resource other than /mcp', async () => {
    app = buildTestApp()

    const leftFor = await authorizeError({
      resource: 'https://evil.example/mcp'
    })

    expect(leftFor.searchParams.get('error')).toBe('invalid_target')
  })

  it('never redirects to an unregistered redirect URI', async () => {
    app = buildTestApp()
    const client = await register()

    const response = await app.inject({
      method: 'GET',
      url: authorizationRequest(client, {
        redirect_uri: 'https://evil.example/callback'
      }).url
    })

    expect(response.statusCode).toBe(400)
    expect(response.headers.location).toBeUndefined()
  })
})

describe('the authorization code', () => {
  async function authorized() {
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const request = authorizationRequest(client)
    const code = codeFrom(await connect(browser, request.url))
    return {client, code, codeVerifier: request.codeVerifier}
  }

  it('can be exchanged only once', async () => {
    app = buildTestApp()
    const {client, code, codeVerifier} = await authorized()

    const first = await exchangeCode(app, client, code, codeVerifier)
    const second = await exchangeCode(app, client, code, codeVerifier)

    expect(first.statusCode).toBe(200)
    expect(second.statusCode).toBe(400)
    expect(second.json()).toMatchObject({error: 'invalid_grant'})
  })

  it('expires after 60 seconds', async () => {
    vi.useFakeTimers({toFake: ['Date']})
    app = buildTestApp()
    const {client, code, codeVerifier} = await authorized()

    vi.advanceTimersByTime(61 * 1000)
    const response = await exchangeCode(app, client, code, codeVerifier)

    expect(response.statusCode).toBe(400)
    expect(response.json()).toMatchObject({error: 'invalid_grant'})
  })

  it('needs the PKCE code verifier', async () => {
    app = buildTestApp()
    const {client, code} = await authorized()

    const response = await exchangeCode(
      app,
      client,
      code,
      'wrong-verifier'.repeat(4)
    )

    expect(response.statusCode).toBe(400)
    expect(response.json()).toMatchObject({error: 'invalid_grant'})
  })
})

describe('a registered client', () => {
  const hour = 60 * 60 * 1000
  const day = 24 * hour

  beforeEach(() => {
    vi.useFakeTimers({toFake: ['Date', 'setInterval', 'clearInterval']})
  })

  it('is deleted when no Account granted it access within a day', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)

    vi.advanceTimersByTime(day + hour)
    const response = await browser.request(authorizationRequest(client).url)

    expect(response.statusCode).toBe(400)
    expect(response.body).toContain('invalid_client')
  })

  it('is kept for its first day', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)

    vi.advanceTimersByTime(day - hour)
    const connection = await connect(browser, authorizationRequest(client).url)

    expect(codeFrom(connection)).not.toBe('')
  })

  it('is kept once an Account granted it access', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    await connect(browser, authorizationRequest(client).url)

    vi.advanceTimersByTime(2 * day)
    const connection = await connect(browser, authorizationRequest(client).url)

    expect(connection.prompts).toEqual([{prompt: 'login'}])
    expect(codeFrom(connection)).not.toBe('')
  })
})
