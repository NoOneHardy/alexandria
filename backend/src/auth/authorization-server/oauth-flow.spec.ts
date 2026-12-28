import {mkdtempSync, readdirSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import type {ConnectInteraction} from '@alexandria/common/connect-interaction-schema'
import {connectRedirectSchema} from '@alexandria/common/connect-redirect-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import {connectResumeSchema} from '@alexandria/common/connect-resume-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectMcpClient} from '../../mcp/testing/connect-mcp-client.ts'
import {listToolsOverHttp} from '../../mcp/testing/list-tools-over-http.ts'
import {
  type Browser,
  createBrowser
} from '../../shared/testing/create-browser.ts'
import {captureLogs} from '../../shared/testing/capture-logs.ts'
import {TEST_ORIGIN} from '../../shared/testing/test-origin.ts'
import {SESSION_COOKIE_NAME} from '../session-cookie-name.ts'
import {logInOnTheWeb} from '../testing/log-in-on-the-web.ts'
import {startWebLogin} from '../testing/start-web-login.ts'
import {submitFakeLogin} from '../testing/submit-fake-login.ts'
import {MCP_SCOPE} from './mcp-scope.ts'
import {answerConnectPages} from './testing/answer-connect-pages.ts'
import {authorizeInBrowser} from './testing/authorize-in-browser.ts'
import {CONNECT_PAGE_ACCEPT} from './testing/connect-page-accept.ts'
import {connectAgent} from './testing/connect-agent.ts'
import {createAuthorizationRequest} from './testing/create-authorization-request.ts'
import {exchangeCode} from './testing/exchange-code.ts'
import {getTokensInBrowser} from './testing/get-tokens-in-browser.ts'
import {leavesTheApp} from './testing/leaves-the-app.ts'
import {registerAgent} from './testing/register-agent.ts'
import {registerClient} from './testing/register-client.ts'
import type {RegisteredClient} from './testing/registered-client.ts'

const CLAUDE_CALLBACK = 'https://claude.ai/api/mcp/auth_callback'

let app: FastifyInstance

afterEach(async () => {
  vi.useRealTimers()
  await app.close()
})

function register(
  metadata?: Record<string, unknown>
): Promise<RegisteredClient> {
  return registerAgent(app, metadata)
}

function readCodeFrom({leftFor}: {leftFor: URL}): string {
  expect(leftFor.origin + leftFor.pathname).toBe(CLAUDE_CALLBACK)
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

  it('registers Claude asking for the mcp scope, which then reaches /mcp', async () => {
    app = buildTestApp()

    const {client, accessToken} = await connectAgent(app, {
      metadata: {
        client_name: 'Claude',
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        scope: MCP_SCOPE
      }
    })

    expect(client).not.toHaveProperty('scope')
    expect(
      (await listToolsOverHttp(app, `Bearer ${accessToken}`)).statusCode
    ).toBe(200)
  })

  it('registers a client asking for offline_access, as every client gets refresh tokens', async () => {
    app = buildTestApp()

    const client = await register({
      redirect_uris: [CLAUDE_CALLBACK],
      scope: `${MCP_SCOPE} offline_access`
    })

    expect(client).not.toHaveProperty('scope')
    expect(client.grant_types).toContain('refresh_token')
  })

  it('keeps the other scopes a client asks for, so openid is refused only when authorizing', async () => {
    app = buildTestApp()

    const client = await register({
      redirect_uris: [CLAUDE_CALLBACK],
      scope: `${MCP_SCOPE}  openid`
    })

    expect(client).toHaveProperty('scope', 'openid')
  })

  it('refuses a client asking for a scope Alexandria does not have', async () => {
    app = buildTestApp()

    const response = await registerClient(app, {
      redirect_uris: [CLAUDE_CALLBACK],
      scope: `${MCP_SCOPE} email`
    })

    expect(response.statusCode).toBe(400)
    expect(response.json()).toMatchObject({error: 'invalid_client_metadata'})
  })

  it('logs a refused registration with the metadata the client sent', async () => {
    const logs = captureLogs()
    app = buildTestApp({LOG_LEVEL: 'warn'}, {logStream: logs.stream})

    await registerClient(app, {
      client_name: 'Claude',
      redirect_uris: [CLAUDE_CALLBACK],
      grant_types: ['authorization_code'],
      scope: 'email',
      logo_uri: 'https://claude.ai/logo.png'
    })

    expect(logs.linesWithMessage('Refused a client registration')).toEqual([
      expect.objectContaining({
        level: 40,
        error: 'invalid_client_metadata',
        errorDescription:
          'scope must only contain Authorization Server supported scope values',
        client: {
          client_name: 'Claude',
          redirect_uris: [CLAUDE_CALLBACK],
          grant_types: ['authorization_code'],
          scope: 'email'
        }
      })
    ])
  })

  it('logs the scope a refused client sent, not what is left of it', async () => {
    const logs = captureLogs()
    app = buildTestApp({LOG_LEVEL: 'warn'}, {logStream: logs.stream})

    await registerClient(app, {
      redirect_uris: ['not a URL'],
      scope: `${MCP_SCOPE} email`
    })

    expect(logs.linesWithMessage('Refused a client registration')).toEqual([
      expect.objectContaining({
        client: {redirect_uris: ['not a URL'], scope: `${MCP_SCOPE} email`}
      })
    ])
  })

  describe('is rate-limited per client IP behind the proxy', () => {
    const registerFrom = (ip: string, url = '/oauth/register') =>
      app.inject({
        method: 'POST',
        url,
        headers: {'x-forwarded-for': ip},
        payload: {
          token_endpoint_auth_method: 'none',
          redirect_uris: [CLAUDE_CALLBACK]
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

    it('takes the hourly limit from OIDC_REGISTRATIONS_PER_HOUR', async () => {
      app = buildTestApp({OIDC_REGISTRATIONS_PER_HOUR: '2'})

      const responses = [
        await registerFrom('203.0.113.1'),
        await registerFrom('203.0.113.1'),
        await registerFrom('203.0.113.1')
      ]

      expect(responses.map(({statusCode}) => statusCode)).toEqual([
        201, 201, 429
      ])
    })
  })
})

describe('connecting an Agent after another Account used the same browser', () => {
  // Leaves oidc-provider's own session with Ada, also once she is logged out.
  async function connectAsAda(
    browser: Browser,
    client: RegisteredClient
  ): Promise<{accessToken: string}> {
    await logInOnTheWeb(browser, '1', 'Ada')
    return getTokensInBrowser(app, browser, client)
  }

  async function openConnectPage(
    browser: Browser,
    client: RegisteredClient
  ): Promise<URL> {
    return browser.follow(
      await browser.request(createAuthorizationRequest(client).url),
      leavesTheApp
    )
  }

  async function resumeAsConnectPage(
    browser: Browser,
    resumeUrl: string
  ): Promise<URL> {
    const resumed = await browser.request(resumeUrl, {
      accept: CONNECT_PAGE_ACCEPT
    })
    const {redirectTo} = connectResumeSchema.parse(resumed.json())
    return new URL(redirectTo, TEST_ORIGIN)
  }

  async function openConsentPage(
    browser: Browser,
    client: RegisteredClient
  ): Promise<URL> {
    const {pathname} = await openConnectPage(browser, client)
    const login = await browser.request(`${pathname}/api/login`, {
      method: 'POST'
    })
    return resumeAsConnectPage(
      browser,
      connectRedirectSchema.parse(login.json()).redirectTo
    )
  }

  async function allowWithoutGoingOn(
    browser: Browser,
    {pathname}: URL
  ): Promise<string> {
    const answered = await browser.request(`${pathname}/api/consent`, {
      method: 'POST',
      json: {decision: 'allow'}
    })
    return connectRedirectSchema.parse(answered.json()).redirectTo
  }

  async function findPromptsForAda(
    client: RegisteredClient
  ): Promise<string[]> {
    const browser = createBrowser(app)
    await logInOnTheWeb(browser, '1', 'Ada')
    const {prompts} = await authorizeInBrowser(
      browser,
      createAuthorizationRequest(client).url,
      {decision: 'deny'}
    )
    return prompts.map(({prompt}) => prompt)
  }

  async function findAccountName(accessToken: string): Promise<string> {
    const agent = await connectMcpClient(app, accessToken)
    const {structuredContent} = await agent.callTool({
      name: 'whoami',
      arguments: {}
    })
    return whoamiOutputSchema.parse(structuredContent).account.displayName
  }

  it('asks the second Account for consent and leaves the Grant of the first alone', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1,2'})
    const client = await register()
    const browser = createBrowser(app)
    const ada = await connectAsAda(browser, client)

    await browser.request('/api/auth/logout', {method: 'POST'})
    await logInOnTheWeb(browser, '2', 'Grace')
    const grace = await getTokensInBrowser(app, browser, client)

    expect(grace.prompts).toMatchObject([
      {prompt: 'login'},
      {prompt: 'consent', accountName: 'Grace'}
    ])
    expect(await findAccountName(grace.accessToken)).toBe('Grace')
    expect(await findAccountName(ada.accessToken)).toBe('Ada')
  })

  it('asks the second Account for consent when the login of the first ended without logging out', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1,2'})
    const client = await register()
    const browser = createBrowser(app)
    await connectAsAda(browser, client)
    browser.forgetCookie(SESSION_COOKIE_NAME)

    const {prompts, leftFor} = await authorizeInBrowser(
      browser,
      createAuthorizationRequest(client).url,
      {fakeLogin: '2'}
    )

    expect(prompts.map(({prompt}) => prompt)).toEqual([
      'login',
      'login',
      'consent'
    ])
    expect(readCodeFrom({leftFor})).not.toBe('')
  })

  it('asks the second Account for consent on a Connect Request opened before the first connected its Agent', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1,2'})
    const client = await register()
    const browser = createBrowser(app)
    const waitingPage = await openConnectPage(browser, client)
    await connectAsAda(browser, client)
    await logInOnTheWeb(browser, '2', 'Grace')

    const {prompts, leftFor} = await answerConnectPages(browser, waitingPage)

    expect(prompts).toMatchObject([
      {prompt: 'login'},
      {prompt: 'consent', accountName: 'Grace'}
    ])
    expect(readCodeFrom({leftFor})).not.toBe('')
  })

  it('asks the second Account for consent on every Connect Request that waited for the login', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1,2'})
    const client = await register()
    const browser = createBrowser(app)
    await connectAsAda(browser, client)
    browser.forgetCookie(SESSION_COOKIE_NAME)
    const waitingPages = [
      await openConnectPage(browser, client),
      await openConnectPage(browser, await register())
    ]

    await logInOnTheWeb(browser, '2', 'Grace')

    for (const waitingPage of waitingPages) {
      const {prompts} = await answerConnectPages(browser, waitingPage)
      expect(prompts).toMatchObject([
        {prompt: 'login'},
        {prompt: 'consent', accountName: 'Grace'}
      ])
    }
  })

  it('creates no Grant for the first Account when the second allows on its consent screen', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1,2'})
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser, '1', 'Ada')
    const adasConsentPage = await openConsentPage(browser, client)
    await logInOnTheWeb(browser, '2', 'Grace')

    const {prompts} = await answerConnectPages(browser, adasConsentPage)

    expect(prompts).toMatchObject([
      {prompt: 'consent', accountName: 'Ada'},
      {prompt: 'login'},
      {prompt: 'consent', accountName: 'Grace'}
    ])
    expect(await findPromptsForAda(client)).toEqual(['login', 'consent'])
  })

  it('creates no Grant when nobody is logged in any more', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser, '1', 'Ada')
    const consentPage = await openConsentPage(browser, client)
    await browser.request('/api/auth/logout', {method: 'POST'})

    await allowWithoutGoingOn(browser, consentPage)

    expect(await findPromptsForAda(client)).toEqual(['login', 'consent'])
  })

  it('never goes on for the second Account with an answer of the first', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1,2'})
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser, '1', 'Ada')
    const consentPage = await openConsentPage(browser, client)
    const resumeUrl = await allowWithoutGoingOn(browser, consentPage)
    await logInOnTheWeb(browser, '2', 'Grace')

    const {prompts, leftFor} = await answerConnectPages(
      browser,
      await resumeAsConnectPage(browser, resumeUrl)
    )

    expect(prompts).toMatchObject([
      {prompt: 'login'},
      {prompt: 'consent', accountName: 'Grace'}
    ])
    expect(readCodeFrom({leftFor})).not.toBe('')
  })

  it('keeps an open consent screen when the same Account has to log in for another request', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser, '1', 'Ada')
    const consentPage = await openConsentPage(browser, client)
    await authorizeInBrowser(
      browser,
      createAuthorizationRequest(await register(), {prompt: 'login'}).url
    )

    const {leftFor} = await answerConnectPages(browser, consentPage)

    expect(readCodeFrom({leftFor})).not.toBe('')
  })

  it('asks nothing when the first Account logs in again', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1,2'})
    const client = await register()
    const browser = createBrowser(app)
    await connectAsAda(browser, client)
    await logInOnTheWeb(browser, '2', 'Grace')
    await authorizeInBrowser(browser, createAuthorizationRequest(client).url, {
      decision: 'deny'
    })

    await logInOnTheWeb(browser, '1', 'Ada')
    const {prompts, leftFor} = await authorizeInBrowser(
      browser,
      createAuthorizationRequest(client).url
    )

    expect(prompts.map(({prompt}) => prompt)).toEqual(['login'])
    expect(readCodeFrom({leftFor})).not.toBe('')
  })
})

describe('authorizing an MCP client', () => {
  it('logs in with the web session, asks consent and issues an access token', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const request = createAuthorizationRequest(client)

    const connection = await authorizeInBrowser(browser, request.url)
    const token = await exchangeCode(
      app,
      client,
      readCodeFrom(connection),
      request.codeVerifier
    )

    expect(connection.prompts).toEqual([
      {
        prompt: 'login',
        agentName: 'Claude',
        returnAddress: {
          kind: 'website',
          address: 'claude.ai',
          mainDomain: 'claude.ai'
        }
      },
      {
        prompt: 'consent',
        agentName: 'Claude',
        accountName: 'Ada',
        returnAddress: {
          kind: 'website',
          address: 'claude.ai',
          mainDomain: 'claude.ai'
        }
      }
    ])
    expect(token.statusCode).toBe(200)
    const {access_token, refresh_token, ...rest} =
      token.json<Record<string, unknown>>()
    expect(rest).toEqual({
      token_type: 'Bearer',
      expires_in: 3600,
      scope: MCP_SCOPE
    })
    // Opaque, not a JWT.
    expect(access_token).toMatch(/^[\w-]{40,}$/)
    expect(refresh_token).toMatch(/^[\w-]{40,}$/)
  })

  it('logs in through the upstream provider without a web session and resumes', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    const request = createAuthorizationRequest(client)

    const connection = await authorizeInBrowser(browser, request.url, {
      fakeLogin: '1'
    })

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
          readCodeFrom(connection),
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
      const request = createAuthorizationRequest(client)
      const code = readCodeFrom(await authorizeInBrowser(browser, request.url))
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

  async function askConsentFor(
    metadata: Record<string, unknown>
  ): Promise<ConnectInteraction | undefined> {
    app = buildTestApp()
    const client = await register(metadata)
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)

    const {prompts} = await authorizeInBrowser(
      browser,
      createAuthorizationRequest(client).url,
      {decision: 'deny'}
    )

    return prompts.find(({prompt}) => prompt === 'consent')
  }

  it('sends no name for a client registered without one', async () => {
    const consent = await askConsentFor({
      redirect_uris: ['https://claude.ai/callback']
    })

    expect(consent).toMatchObject({agentName: null})
  })

  it('sends no name for a client whose name is only spaces', async () => {
    const consent = await askConsentFor({
      client_name: '   ',
      redirect_uris: ['https://claude.ai/callback']
    })

    expect(consent).toMatchObject({agentName: null})
  })

  it.each([
    ['https://example.co.uk/callback', 'example.co.uk', 'example.co.uk'],
    [
      'https://agents.example.co.uk/callback',
      'agents.example.co.uk',
      'example.co.uk'
    ],
    [
      'https://claude-ai.login-helper.example/callback',
      'claude-ai.login-helper.example',
      'login-helper.example'
    ],
    [
      'https://impostor.github.io/callback',
      'impostor.github.io',
      'impostor.github.io'
    ],
    [
      'https://agent.example:8443/callback',
      'agent.example:8443',
      'agent.example'
    ],
    ['https://203.0.113.7/callback', '203.0.113.7', null]
  ])(
    'says that %s is a website, with its main domain',
    async (redirectUri, address, mainDomain) => {
      const consent = await askConsentFor({redirect_uris: [redirectUri]})

      expect(consent).toMatchObject({
        returnAddress: {kind: 'website', address, mainDomain}
      })
    }
  )

  it.each([
    ['http://127.0.0.1:33418/callback', '127.0.0.1:33418'],
    ['http://localhost:33418/callback', 'localhost:33418'],
    ['http://[::1]:33418/callback', '[::1]:33418']
  ])('says that %s is this device', async (redirectUri, address) => {
    const consent = await askConsentFor({redirect_uris: [redirectUri]})

    expect(consent).toMatchObject({
      returnAddress: {kind: 'device', address, mainDomain: null}
    })
  })

  it("says that an app's own link is one, without what follows its path", async () => {
    const consent = await askConsentFor({
      application_type: 'native',
      redirect_uris: ['com.example.fernschreiber:/connected?from=alexandria']
    })

    expect(consent).toMatchObject({
      returnAddress: {
        kind: 'app',
        address: 'com.example.fernschreiber:/connected',
        mainDomain: null
      }
    })
  })

  it("keeps an app's link as it was registered apart from its query", async () => {
    const consent = await askConsentFor({
      application_type: 'native',
      redirect_uris: ['com.example.fernschreiber://connected/done?from=a']
    })

    expect(consent).toMatchObject({
      returnAddress: {
        kind: 'app',
        address: 'com.example.fernschreiber://connected/done'
      }
    })
  })

  it('refuses a consent decision while the authorization still asks to log in', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    const loginPrompt = await browser.follow(
      await browser.request(createAuthorizationRequest(client).url),
      leavesTheApp
    )

    const response = await browser.request(
      `${loginPrompt.pathname}/api/consent`,
      {method: 'POST', json: {decision: 'allow'}}
    )

    expect(response.statusCode).toBe(400)
    expect(response.json()).toMatchObject({
      title: 'Authorization not found',
      detail: 'This authorization asks no consent'
    })
  })

  it('sends a disallowed account to the not allowed page', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1'})
    const client = await register()
    const browser = createBrowser(app)
    const first = await browser.follow(
      await browser.request(createAuthorizationRequest(client).url),
      leavesTheApp
    )
    const login = await browser.request(`${first.pathname}/api/login`, {
      method: 'POST'
    })
    const loginPage = connectRedirectSchema.parse(login.json()).redirectTo
    const fakePage = await startWebLogin(
      browser,
      loginPage.replace(/^\/login\?/, '/api/auth/login?')
    )

    const callback = await submitFakeLogin(browser, fakePage, '2')
    const stillLogin = await browser.request(`${first.pathname}/api/login`, {
      method: 'POST'
    })

    expect(callback.headers.location).toBe('/not-allowed')
    expect(connectRedirectSchema.parse(stillLogin.json()).redirectTo).toBe(
      loginPage
    )
  })

  it('remembers consent per client and Account', async () => {
    app = buildTestApp()
    const client = await register()
    await authorizeInBrowser(
      createBrowser(app),
      createAuthorizationRequest(client).url,
      {
        fakeLogin: '1'
      }
    )

    const laterBrowser = createBrowser(app)
    await logInOnTheWeb(laterBrowser)
    const later = await authorizeInBrowser(
      laterBrowser,
      createAuthorizationRequest(client).url
    )

    expect(later.prompts.map(({prompt}) => prompt)).toEqual(['login'])
    expect(readCodeFrom(later)).not.toBe('')
  })

  it('ends the flow with an error to the client when the person denies', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)

    const {leftFor} = await authorizeInBrowser(
      browser,
      createAuthorizationRequest(client).url,
      {
        decision: 'deny'
      }
    )

    expect(leftFor.origin + leftFor.pathname).toBe(CLAUDE_CALLBACK)
    expect(leftFor.searchParams.get('error')).toBe('access_denied')
    expect(leftFor.searchParams.get('code')).toBeNull()
  })

  it('ignores a consent decision sent without the interaction cookie', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const first = await browser.follow(
      await browser.request(createAuthorizationRequest(client).url),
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
      await browser.request(createAuthorizationRequest(client).url),
      leavesTheApp
    )

    const response = await browser.request(`/connect/other-uid/api/interaction`)
    const [, uid] = /^\/connect\/([^/]+)$/.exec(first.pathname) ?? []

    expect(uid).toEqual(expect.any(String))
    expect(response.statusCode).toBe(400)
  })
})

describe('the authorization request', () => {
  async function authorizeWithParameters(
    parameters: Record<string, string>
  ): Promise<URL> {
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const {leftFor} = await authorizeInBrowser(
      browser,
      createAuthorizationRequest(client, parameters).url
    )
    return leftFor
  }

  it('requires PKCE', async () => {
    app = buildTestApp()

    const leftFor = await authorizeWithParameters({
      code_challenge: '',
      code_challenge_method: ''
    })

    expect(leftFor.searchParams.get('error')).toBe('invalid_request')
  })

  it('refuses the plain PKCE method', async () => {
    app = buildTestApp()

    const leftFor = await authorizeWithParameters({
      code_challenge_method: 'plain'
    })

    expect(leftFor.searchParams.get('error')).toBe('invalid_request')
  })

  it('refuses the openid scope, so no ID token is ever issued', async () => {
    app = buildTestApp()

    const leftFor = await authorizeWithParameters({scope: 'openid mcp'})

    expect(leftFor.searchParams.get('error')).toBe('invalid_scope')
  })

  it('refuses any resource other than /mcp', async () => {
    app = buildTestApp()

    const leftFor = await authorizeWithParameters({
      resource: 'https://evil.example/mcp'
    })

    expect(leftFor.searchParams.get('error')).toBe('invalid_target')
  })

  it('never redirects to an unregistered redirect URI', async () => {
    app = buildTestApp()
    const client = await register()

    const response = await app.inject({
      method: 'GET',
      url: createAuthorizationRequest(client, {
        redirect_uri: 'https://evil.example/callback'
      }).url,
      headers: {accept: 'application/json'}
    })

    expect(response.statusCode).toBe(400)
    expect(response.headers.location).toBeUndefined()
  })
})

describe('the authorization code', () => {
  async function obtainAuthorizationCode() {
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const request = createAuthorizationRequest(client)
    const code = readCodeFrom(await authorizeInBrowser(browser, request.url))
    return {client, code, codeVerifier: request.codeVerifier}
  }

  it('can be exchanged only once', async () => {
    app = buildTestApp()
    const {client, code, codeVerifier} = await obtainAuthorizationCode()

    const first = await exchangeCode(app, client, code, codeVerifier)
    const second = await exchangeCode(app, client, code, codeVerifier)

    expect(first.statusCode).toBe(200)
    expect(second.statusCode).toBe(400)
    expect(second.json()).toMatchObject({error: 'invalid_grant'})
  })

  it('expires after 60 seconds', async () => {
    vi.useFakeTimers({toFake: ['Date']})
    app = buildTestApp()
    const {client, code, codeVerifier} = await obtainAuthorizationCode()

    vi.advanceTimersByTime(61 * 1000)
    const response = await exchangeCode(app, client, code, codeVerifier)

    expect(response.statusCode).toBe(400)
    expect(response.json()).toMatchObject({error: 'invalid_grant'})
  })

  it('needs the PKCE code verifier', async () => {
    app = buildTestApp()
    const {client, code} = await obtainAuthorizationCode()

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
    const response = await browser.request(
      createAuthorizationRequest(client).url,
      {accept: 'application/json'}
    )

    expect(response.statusCode).toBe(400)
    expect(response.body).toContain('invalid_client')
  })

  it('is kept for its first day', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)

    vi.advanceTimersByTime(day - hour)
    const connection = await authorizeInBrowser(
      browser,
      createAuthorizationRequest(client).url
    )

    expect(readCodeFrom(connection)).not.toBe('')
  })

  it('is kept once an Account granted it access', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    await authorizeInBrowser(browser, createAuthorizationRequest(client).url)

    vi.advanceTimersByTime(2 * day)
    const connection = await authorizeInBrowser(
      browser,
      createAuthorizationRequest(client).url
    )

    expect(connection.prompts.map(({prompt}) => prompt)).toEqual(['login'])
    expect(readCodeFrom(connection)).not.toBe('')
  })
})
