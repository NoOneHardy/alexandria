import {connectInteractionSchema} from '@alexandria/common/connect-interaction-schema'
import {connectRedirectSchema} from '@alexandria/common/connect-redirect-schema'
import {
  type ConnectResume,
  connectResumeSchema
} from '@alexandria/common/connect-resume-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {
  type Browser,
  createBrowser
} from '../../shared/testing/create-browser.ts'
import {logInOnTheWeb} from '../testing/log-in-on-the-web.ts'
import {authorizeInBrowser} from './testing/authorize-in-browser.ts'
import {CONNECT_PAGE_ACCEPT} from './testing/connect-page-accept.ts'
import {createAuthorizationRequest} from './testing/create-authorization-request.ts'
import {exchangeCode} from './testing/exchange-code.ts'
import {leavesTheApp} from './testing/leaves-the-app.ts'
import {registerAgent} from './testing/register-agent.ts'
import {registerClient} from './testing/register-client.ts'
import type {RegisteredClient} from './testing/registered-client.ts'

const CLAUDE_CALLBACK = 'https://claude.ai/api/mcp/auth_callback'
const BROWSER_ACCEPT = 'text/html,application/xhtml+xml,*/*;q=0.8'
const BROKEN_REQUEST_PATH = '/api/auth/broken-connect-request'
const TEN_MINUTES_MS = 10 * 60 * 1000

let app: FastifyInstance

afterEach(async () => {
  vi.useRealTimers()
  await app.close()
})

function register(
  metadata: Record<string, unknown> = {}
): Promise<RegisteredClient> {
  return registerAgent(app, {
    client_name: 'Claude',
    redirect_uris: [CLAUDE_CALLBACK],
    ...metadata
  })
}

async function openConnectPage(
  browser: Browser,
  client: RegisteredClient
): Promise<string> {
  const page = await browser.follow(
    await browser.request(createAuthorizationRequest(client).url),
    leavesTheApp
  )
  return page.pathname
}

async function readInteraction(browser: Browser, connectPage: string) {
  const response = await browser.request(`${connectPage}/api/interaction`)
  expect(response.statusCode).toBe(200)
  return connectInteractionSchema.parse(response.json())
}

function readRedirect(response: LightMyRequestResponse): string {
  expect(response.statusCode).toBe(200)
  return connectRedirectSchema.parse(response.json()).redirectTo
}

function readResume(response: LightMyRequestResponse): ConnectResume {
  expect(response.statusCode).toBe(200)
  return connectResumeSchema.parse(response.json())
}

// Sends the answer without going on, as when the browser loses its connection
// right after.
async function answerWithoutGoingOn(
  browser: Browser,
  consentPage: string,
  decision: 'allow' | 'deny'
): Promise<string> {
  return readRedirect(
    await browser.request(`${consentPage}/api/consent`, {
      method: 'POST',
      json: {decision}
    })
  )
}

// Up to the consent prompt, the way the connect page gets there.
async function openConsent(
  browser: Browser,
  client: RegisteredClient
): Promise<string> {
  const loginPage = await openConnectPage(browser, client)
  const resumed = await browser.request(
    readRedirect(
      await browser.request(`${loginPage}/api/login`, {method: 'POST'})
    ),
    {accept: CONNECT_PAGE_ACCEPT}
  )
  return readRedirect(resumed)
}

describe('a Connect Request that asks to log in', () => {
  it('sends the name and address of the waiting Agent to a browser that is not logged in', async () => {
    app = buildTestApp()
    const browser = createBrowser(app)

    const interaction = await readInteraction(
      browser,
      await openConnectPage(
        browser,
        await register({
          client_name: 'Claude',
          redirect_uris: ['https://claude-ai.login-helper.example/callback']
        })
      )
    )

    expect(interaction).toEqual({
      prompt: 'login',
      agentName: 'Claude',
      returnAddress: {
        kind: 'website',
        address: 'claude-ai.login-helper.example',
        mainDomain: 'login-helper.example'
      }
    })
  })

  it('sends no name for a waiting Agent registered without one', async () => {
    app = buildTestApp()
    const browser = createBrowser(app)
    const registration = await registerClient(app, {
      redirect_uris: ['http://127.0.0.1:33418/callback']
    })

    const interaction = await readInteraction(
      browser,
      await openConnectPage(browser, registration.json())
    )

    expect(interaction).toMatchObject({
      prompt: 'login',
      agentName: null,
      returnAddress: {kind: 'device', address: '127.0.0.1:33418'}
    })
  })

  it('leads a browser that is not logged in to the login page, which leads back', async () => {
    app = buildTestApp()
    const browser = createBrowser(app)
    const connectPage = await openConnectPage(browser, await register())

    const login = await browser.request(`${connectPage}/api/login`, {
      method: 'POST'
    })

    expect(readRedirect(login)).toBe(
      `/login?returnTo=${encodeURIComponent(connectPage)}`
    )
  })
})

describe('where an answered Connect Request goes', () => {
  it('tells the connect page that the next step is the consent prompt', async () => {
    app = buildTestApp()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)

    const loginPage = await openConnectPage(browser, await register())
    const resume = readResume(
      await browser.request(
        readRedirect(
          await browser.request(`${loginPage}/api/login`, {method: 'POST'})
        ),
        {accept: CONNECT_PAGE_ACCEPT}
      )
    )
    const consentPage = resume.redirectTo

    expect(resume.outcome).toBe('asks')
    expect(consentPage).toMatch(/^\/connect\/[\w-]+$/)
    expect(await readInteraction(browser, consentPage)).toMatchObject({
      prompt: 'consent'
    })
  })

  it("tells the connect page the Agent's address with a code that works", async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const request = createAuthorizationRequest(client)
    const loginPage = (
      await browser.follow(await browser.request(request.url), leavesTheApp)
    ).pathname
    const consentPage = readRedirect(
      await browser.request(
        readRedirect(
          await browser.request(`${loginPage}/api/login`, {method: 'POST'})
        ),
        {accept: CONNECT_PAGE_ACCEPT}
      )
    )

    const answered = await browser.request(
      readRedirect(
        await browser.request(`${consentPage}/api/consent`, {
          method: 'POST',
          json: {decision: 'allow'}
        })
      ),
      {accept: CONNECT_PAGE_ACCEPT}
    )

    const leftFor = new URL(readRedirect(answered))
    expect(readResume(answered).outcome).toBe('connected')
    expect(answered.headers.location).toBeUndefined()
    expect(leftFor.origin + leftFor.pathname).toBe(CLAUDE_CALLBACK)
    const token = await exchangeCode(
      app,
      client,
      leftFor.searchParams.get('code') ?? '',
      request.codeVerifier
    )
    expect(token.statusCode).toBe(200)
  })

  it("tells the connect page the Agent's address at once when the Account connected it before", async () => {
    app = buildTestApp()
    const client = await register()
    const granting = createBrowser(app)
    await logInOnTheWeb(granting)
    await authorizeInBrowser(granting, createAuthorizationRequest(client).url)
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const loginPage = await openConnectPage(browser, client)

    const resumed = await browser.request(
      readRedirect(
        await browser.request(`${loginPage}/api/login`, {method: 'POST'})
      ),
      {accept: CONNECT_PAGE_ACCEPT}
    )

    const leftFor = new URL(readRedirect(resumed))
    expect(readResume(resumed).outcome).toBe('connected')
    expect(leftFor.origin + leftFor.pathname).toBe(CLAUDE_CALLBACK)
    expect(leftFor.searchParams.get('code')).toEqual(expect.any(String))
  })

  it('tells the connect page that the Agent gets a refusal', async () => {
    app = buildTestApp()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const consentPage = await openConsent(browser, await register())

    const answered = await browser.request(
      readRedirect(
        await browser.request(`${consentPage}/api/consent`, {
          method: 'POST',
          json: {decision: 'deny'}
        })
      ),
      {accept: CONNECT_PAGE_ACCEPT}
    )

    const leftFor = new URL(readRedirect(answered))
    expect(readResume(answered).outcome).toBe('refused')
    expect(leftFor.searchParams.get('error')).toBe('access_denied')
    expect(leftFor.searchParams.get('code')).toBeNull()
  })

  it("never takes the outcome from the Agent's own address", async () => {
    app = buildTestApp()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const consentPage = await openConsent(
      browser,
      await register({redirect_uris: [`${CLAUDE_CALLBACK}?code=1`]})
    )

    const answered = await browser.request(
      await answerWithoutGoingOn(browser, consentPage, 'deny'),
      {accept: CONNECT_PAGE_ACCEPT}
    )

    expect(readResume(answered).outcome).toBe('refused')
    expect(new URL(readRedirect(answered)).searchParams.get('code')).toBe('1')
  })
})

describe('a Connect Request that was answered', () => {
  async function answer(
    browser: Browser,
    client: RegisteredClient,
    decision: 'allow' | 'deny'
  ): Promise<string> {
    const consentPage = await openConsent(browser, client)
    const resume = readRedirect(
      await browser.request(`${consentPage}/api/consent`, {
        method: 'POST',
        json: {decision}
      })
    )
    await browser.request(resume, {accept: CONNECT_PAGE_ACCEPT})
    return consentPage
  }

  it.each(['allow', 'deny'] as const)(
    'tells the Account that answered that it chose to %s',
    async (decision) => {
      app = buildTestApp()
      const browser = createBrowser(app)
      await logInOnTheWeb(browser)

      const consentPage = await answer(browser, await register(), decision)

      expect(await readInteraction(browser, consentPage)).toEqual({
        prompt: 'none',
        answer: decision,
        agentName: 'Claude'
      })
    }
  )

  it('remembers an Agent without a name as one', async () => {
    app = buildTestApp()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const registration = await registerClient(app, {
      redirect_uris: [CLAUDE_CALLBACK]
    })

    const consentPage = await answer(browser, registration.json(), 'allow')

    expect(await readInteraction(browser, consentPage)).toMatchObject({
      prompt: 'none',
      agentName: null
    })
  })

  it('tells nobody else what was answered', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1,2'})
    const browser = createBrowser(app)
    await logInOnTheWeb(browser, '1')
    const consentPage = await answer(browser, await register(), 'allow')
    const otherAccount = createBrowser(app)
    await logInOnTheWeb(otherAccount, '2')

    const answers = [
      await otherAccount.request(`${consentPage}/api/interaction`),
      await createBrowser(app).request(`${consentPage}/api/interaction`)
    ]

    for (const response of answers) {
      expect(response.statusCode).toBe(400)
      expect(response.json()).toMatchObject({title: 'Authorization not found'})
      expect(response.body).not.toContain('Claude')
    }
  })

  it('refuses a second answer', async () => {
    app = buildTestApp()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const consentPage = await answer(browser, await register(), 'deny')

    const second = await browser.request(`${consentPage}/api/consent`, {
      method: 'POST',
      json: {decision: 'allow'}
    })

    expect(second.statusCode).toBe(400)
    expect(await readInteraction(browser, consentPage)).toMatchObject({
      answer: 'deny'
    })
  })
})

describe('a Connect Request answered a second time before the browser went on', () => {
  async function askAgain(
    browser: Browser,
    client: RegisteredClient
  ): Promise<string[]> {
    const later = createBrowser(app)
    await logInOnTheWeb(later)
    const {prompts} = await authorizeInBrowser(
      later,
      createAuthorizationRequest(client).url,
      {decision: 'deny'}
    )
    return prompts.map(({prompt}) => prompt)
  }

  it('leaves no Grant behind when the person refuses after all', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const consentPage = await openConsent(browser, client)
    await answerWithoutGoingOn(browser, consentPage, 'allow')

    const refused = await browser.request(
      await answerWithoutGoingOn(browser, consentPage, 'deny'),
      {accept: CONNECT_PAGE_ACCEPT}
    )

    expect(readResume(refused).outcome).toBe('refused')
    expect(await readInteraction(browser, consentPage)).toMatchObject({
      prompt: 'none',
      answer: 'deny'
    })
    expect(await askAgain(browser, client)).toEqual(['login', 'consent'])
  })

  it('connects the Agent when the person allows it after all', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const consentPage = await openConsent(browser, client)
    await answerWithoutGoingOn(browser, consentPage, 'deny')

    const allowed = await browser.request(
      await answerWithoutGoingOn(browser, consentPage, 'allow'),
      {accept: CONNECT_PAGE_ACCEPT}
    )

    expect(readResume(allowed).outcome).toBe('connected')
    expect(await askAgain(browser, client)).toEqual(['login'])
  })

  it('keeps one Grant when the person allows twice and then refuses', async () => {
    app = buildTestApp()
    const client = await register()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const consentPage = await openConsent(browser, client)
    await answerWithoutGoingOn(browser, consentPage, 'allow')
    await answerWithoutGoingOn(browser, consentPage, 'allow')

    await browser.request(
      await answerWithoutGoingOn(browser, consentPage, 'deny'),
      {accept: CONNECT_PAGE_ACCEPT}
    )

    expect(await askAgain(browser, client)).toEqual(['login', 'consent'])
  })
})

describe('a Connect Request that is unknown', () => {
  it('is no longer open for a uid that was never given out', async () => {
    app = buildTestApp()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)

    const response = await browser.request('/connect/made-up/api/interaction')

    expect(response.statusCode).toBe(400)
    expect(response.json()).toMatchObject({title: 'Authorization not found'})
  })

  it('is no longer open 10 minutes after it was started, unanswered', async () => {
    vi.useFakeTimers({toFake: ['Date']})
    app = buildTestApp()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const consentPage = await openConsent(browser, await register())

    vi.advanceTimersByTime(TEN_MINUTES_MS + 1000)
    const response = await browser.request(`${consentPage}/api/interaction`)

    expect(response.statusCode).toBe(400)
  })
})

describe('a Connect Request that cannot go back to its Agent', () => {
  async function openBrokenRequest(
    browser: Browser,
    authorizationUrl: string
  ): Promise<LightMyRequestResponse> {
    const page = await browser.request(authorizationUrl, {
      accept: BROWSER_ACCEPT
    })
    expect(page.statusCode).toBe(303)
    expect(page.headers.location).toBe('/broken-request')
    return browser.request(BROKEN_REQUEST_PATH)
  }

  it('says that the Agent is unknown, without its client ID', async () => {
    vi.useFakeTimers({toFake: ['Date'], now: new Date('2026-12-25T14:32:08Z')})
    app = buildTestApp()
    const browser = createBrowser(app)

    const details = await openBrokenRequest(
      browser,
      createAuthorizationRequest({
        client_id: 'removed-client',
        redirect_uris: [CLAUDE_CALLBACK],
        grant_types: []
      }).url
    )

    expect(details.statusCode).toBe(200)
    expect(details.json()).toEqual({
      kind: 'unknown-agent',
      error: 'invalid_client',
      description: 'client is invalid',
      agentKnown: false,
      agentName: null,
      returnAddress: CLAUDE_CALLBACK,
      time: '2026-12-25T14:32:08.000Z'
    })
    expect(details.body).not.toContain('removed-client')
  })

  it('names the Agent and the address it asked for but did not register', async () => {
    app = buildTestApp()
    const browser = createBrowser(app)

    const details = await openBrokenRequest(
      browser,
      createAuthorizationRequest(await register(), {
        redirect_uri: 'https://evil.example/callback?code=secret#token=secret'
      }).url
    )

    expect(details.json()).toMatchObject({
      kind: 'wrong-return-address',
      error: 'invalid_redirect_uri',
      agentKnown: true,
      agentName: 'Claude',
      returnAddress: 'https://evil.example/callback'
    })
    expect(details.body).not.toContain('secret')
  })

  it('never shows a user name or password in the address the Agent asked for', async () => {
    app = buildTestApp()
    const browser = createBrowser(app)

    const details = await openBrokenRequest(
      browser,
      createAuthorizationRequest(await register(), {
        redirect_uri: 'https://mallory:hunter2@evil.example/callback?a=1'
      }).url
    )

    expect(details.json()).toMatchObject({
      returnAddress: 'https://evil.example/callback'
    })
    expect(details.body).not.toMatch(/mallory|hunter2/)
  })

  it('carries the details in a cookie that scripts can’t read and only its own route gets', async () => {
    app = buildTestApp()

    const page = await app.inject({
      url: createAuthorizationRequest(await register(), {
        redirect_uri: 'https://evil.example/callback'
      }).url,
      headers: {accept: BROWSER_ACCEPT}
    })

    expect(page.cookies).toContainEqual(
      expect.objectContaining({
        name: 'alexandria_broken_connect_request',
        path: '/api/auth/broken-connect-request',
        httpOnly: true,
        sameSite: 'Lax',
        maxAge: 600
      })
    )
  })

  it('leaves the state, code challenge and client ID out', async () => {
    app = buildTestApp()
    const browser = createBrowser(app)
    const client = await register()

    const details = await openBrokenRequest(
      browser,
      createAuthorizationRequest(client, {
        redirect_uri: 'https://evil.example/callback',
        state: 'state-of-the-agent',
        code_challenge: 'challenge-of-the-agent'
      }).url
    )

    for (const left of [
      'state-of-the-agent',
      'challenge-of-the-agent',
      client.client_id
    ]) {
      expect(details.body).not.toContain(left)
    }
  })

  it('keeps values that try to inject HTML out of the redirect and sends them as data', async () => {
    app = buildTestApp()
    const browser = createBrowser(app)
    const markup = '<img src=x onerror=alert(1)>'
    const address = 'https://evil.example/"><script>alert(1)</script>'
    const page = await browser.request(
      createAuthorizationRequest(await register({client_name: markup}), {
        redirect_uri: address
      }).url,
      {accept: BROWSER_ACCEPT}
    )

    const details = await browser.request(BROKEN_REQUEST_PATH)

    expect(page.headers.location).toBe('/broken-request')
    expect(page.body).not.toMatch(/img|script|evil/)
    expect(JSON.stringify(page.headers['set-cookie'])).not.toMatch(
      /img|script|evil/
    )
    expect(details.headers['content-type']).toMatch(/^application\/json/)
    expect(details.json()).toMatchObject({
      agentName: markup,
      returnAddress: address
    })
  })

  it('cuts a value that is too long to read', async () => {
    app = buildTestApp()
    const browser = createBrowser(app)

    const details = await openBrokenRequest(
      browser,
      createAuthorizationRequest(
        await register({client_name: 'N'.repeat(5000)}),
        {redirect_uri: `https://evil.example/${'a'.repeat(5000)}`}
      ).url
    )

    expect(details.json()).toMatchObject({
      agentName: `${'N'.repeat(200)}…`,
      returnAddress: `https://evil.example/${'a'.repeat(179)}…`
    })
  })

  it('says that a request opened again after its answer is no longer open', async () => {
    app = buildTestApp()
    const browser = createBrowser(app)
    await logInOnTheWeb(browser)
    const consentPage = await openConsent(browser, await register())
    const resume = readRedirect(
      await browser.request(`${consentPage}/api/consent`, {
        method: 'POST',
        json: {decision: 'allow'}
      })
    )
    await browser.request(resume)

    const again = await browser.request(resume, {accept: BROWSER_ACCEPT})
    const details = await browser.request(BROKEN_REQUEST_PATH)

    expect(again.headers.location).toBe('/broken-request')
    expect(details.json()).toMatchObject({kind: 'no-longer-open'})
  })

  it('says of any other broken request what failed', async () => {
    app = buildTestApp()
    const browser = createBrowser(app)

    const details = await openBrokenRequest(
      browser,
      '/oauth/authorize?response_type=code'
    )

    expect(details.json()).toMatchObject({
      kind: 'other',
      error: 'invalid_request',
      agentKnown: false,
      agentName: null,
      returnAddress: null
    })
  })

  it('shows nothing to a browser that had no broken request', async () => {
    app = buildTestApp()

    const details = await createBrowser(app).request(BROKEN_REQUEST_PATH)

    expect(details.statusCode).toBe(204)
  })

  it('shows nothing for a cookie that Alexandria did not sign', async () => {
    app = buildTestApp()
    const forged = Buffer.from(
      JSON.stringify({
        kind: 'other',
        error: 'Call 555',
        description: null,
        agentKnown: false,
        agentName: null,
        returnAddress: null,
        time: ''
      })
    ).toString('base64url')

    const details = await app.inject({
      url: BROKEN_REQUEST_PATH,
      headers: {cookie: `alexandria_broken_connect_request=${forged}.forged`}
    })

    expect(details.statusCode).toBe(204)
  })
})
