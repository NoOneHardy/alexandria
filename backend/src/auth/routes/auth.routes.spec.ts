import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {accountSchema} from '@alexandria/common/account-schema'
import {refusedLoginSchema} from '@alexandria/common/refused-login-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {createBrowser} from '../../shared/testing/create-browser.ts'
import {readLocation} from '../../shared/testing/read-location.ts'
import {TEST_ORIGIN} from '../../shared/testing/test-origin.ts'
import {SESSION_COOKIE_NAME} from '../session-cookie-name.ts'
import {logInThroughFake} from '../testing/log-in-through-fake.ts'
import {readLoginStateCookie} from '../testing/read-login-state-cookie.ts'
import {readSessionCookie} from '../testing/read-session-cookie.ts'
import {startWebLogin} from '../testing/start-web-login.ts'
import {submitFakeLogin} from '../testing/submit-fake-login.ts'

describe('web login through the fake upstream provider', () => {
  let app: FastifyInstance

  afterEach(async () => {
    vi.useRealTimers()
    await app.close()
  })

  async function fetchMe(cookies: Record<string, string>) {
    const response = await app.inject({method: 'GET', url: '/api/me', cookies})
    expect(response.statusCode).toBe(200)
    return accountSchema.parse(response.json())
  }

  it('logs an allowed Account in and returns it to the page it asked for', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1'})

    const callback = await logInThroughFake(app, {
      id: '1',
      name: 'Ada Lovelace',
      returnTo: '/ideas?view=village'
    })

    expect(callback.statusCode).toBe(303)
    expect(readLocation(callback)).toBe('/ideas?view=village')
    expect(await fetchMe(readSessionCookie(callback))).toMatchObject({
      displayName: 'Ada Lovelace',
      avatarUrl: null
    })
  })

  it('keeps the session in an opaque HTTP-only cookie lasting 30 days', async () => {
    vi.useFakeTimers({toFake: ['Date'], now: new Date('2026-12-01T12:00:00Z')})
    app = buildTestApp()

    const callback = await logInThroughFake(app, {id: '1'})

    const cookie = callback.cookies.find(
      ({name}) => name === SESSION_COOKIE_NAME
    )
    expect(cookie).toMatchObject({
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
      expires: new Date('2026-12-31T12:00:00Z')
    })
    expect(cookie?.secure).toBeUndefined()
    expect(cookie?.value).toMatch(/^[\w-]{40,}$/)
  })

  it('marks the session cookie Secure when the public base URL is HTTPS', async () => {
    app = buildTestApp({PUBLIC_BASE_URL: 'https://alexandria.example'})

    const callback = await logInThroughFake(app, {id: '1'})

    expect(
      callback.cookies.find(({name}) => name === SESSION_COOKIE_NAME)
    ).toMatchObject({secure: true})
  })

  it('falls back to the login as display name and refreshes it on every login', async () => {
    app = buildTestApp()

    const first = await fetchMe(
      readSessionCookie(await logInThroughFake(app, {id: '1'}))
    )
    const second = await fetchMe(
      readSessionCookie(await logInThroughFake(app, {id: '1', name: 'Ada'}))
    )

    expect(first.displayName).toBe('fake-user-1')
    expect(second).toEqual({...first, displayName: 'Ada'})
  })

  it('refuses an ID that is not on the allow list', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1,2'})

    const callback = await logInThroughFake(app, {id: '3', name: 'Mallory'})

    expect(callback.statusCode).toBe(303)
    expect(readLocation(callback)).toBe('/not-allowed')
    expect(
      callback.cookies.find(({name}) => name === SESSION_COOKIE_NAME)
    ).toBeUndefined()
  })

  describe('the refused login', () => {
    async function fetchRefusedLogin(
      browser: ReturnType<typeof createBrowser>
    ) {
      return browser.request('/api/auth/refused-login')
    }

    it('tells the browser that was not let in its GitHub name and user ID', async () => {
      app = buildTestApp({ALLOWED_GITHUB_IDS: '1'})
      const browser = createBrowser(app)
      await submitFakeLogin(browser, await startWebLogin(browser), '48210377')

      const response = await fetchRefusedLogin(browser)

      expect(response.statusCode).toBe(200)
      expect(refusedLoginSchema.parse(response.json())).toEqual({
        login: 'fake-user-48210377',
        githubId: '48210377'
      })
    })

    it('is kept in an HTTP-only cookie lasting ten minutes', async () => {
      app = buildTestApp({PUBLIC_BASE_URL: 'https://alexandria.example'})

      const callback = await logInThroughFake(app, {id: '3'})

      expect(
        callback.cookies.find(({name}) => name === 'alexandria_refused_login')
      ).toMatchObject({
        path: '/api/auth/refused-login',
        httpOnly: true,
        sameSite: 'Lax',
        secure: true,
        maxAge: 600
      })
    })

    it('is unknown to a browser that was never refused', async () => {
      app = buildTestApp()

      const response = await fetchRefusedLogin(createBrowser(app))

      expect(response.statusCode).toBe(204)
      expect(response.body).toBe('')
    })

    it.each([
      ['a cookie the person wrote', '{"login":"octocat","githubId":"1"}'],
      [
        'a cookie whose ID the person changed',
        (signed: string) => signed.replace('48210377', '1')
      ]
    ] as const)('ignores %s', async (_case, forge) => {
      app = buildTestApp()
      const callback = await logInThroughFake(app, {id: '48210377'})
      const signed = decodeURIComponent(
        callback.cookies.find(({name}) => name === 'alexandria_refused_login')
          ?.value ?? ''
      )
      const forged = typeof forge === 'string' ? forge : forge(signed)

      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/refused-login',
        headers: {
          cookie: `alexandria_refused_login=${encodeURIComponent(forged)}`
        }
      })

      expect(signed).toContain('48210377')
      expect(response.statusCode).toBe(204)
    })
  })

  it.each([
    ['//evil.example/phish', '/'],
    ['https://evil.example/', '/'],
    ['/\\evil.example', '/'],
    ['/.//evil.example', '/'],
    ['/a/..//evil.example', '/'],
    ['/%2e//evil.example', '/'],
    ['/./\\evil.example', '/'],
    ['ideas', '/'],
    ['', '/'],
    ['/ideas/42#notes', '/ideas/42#notes']
  ])('sends returnTo %j back as %j', async (returnTo, expected) => {
    app = buildTestApp()

    const callback = await logInThroughFake(app, {id: '1', returnTo})

    expect(readLocation(callback)).toBe(expected)
  })

  it('serves the fake provider a login page for entering an ID and a name', async () => {
    app = buildTestApp()
    const start = await app.inject({method: 'GET', url: '/api/auth/login'})
    const page = new URL(readLocation(start))

    const response = await app.inject({
      method: 'GET',
      url: page.pathname + page.search
    })

    expect(page.origin).toBe(TEST_ORIGIN)
    expect(response.headers['content-type']).toMatch(/^text\/html/)
    expect(response.body).toContain('<label for="id">GitHub user ID</label>')
    expect(response.body).toContain('<label for="name">Display name</label>')
  })

  it('warns loudly at startup when the fake provider is configured', async () => {
    const lines: string[] = []
    app = buildTestApp(
      {LOG_LEVEL: 'warn'},
      {logStream: {write: (line) => lines.push(line)}}
    )
    await app.ready()

    expect(lines.join('')).toMatch(/AUTH_PROVIDER=fake/)
  })

  describe('the login state', () => {
    async function requestCallbackWith(
      state: string,
      cookies: Record<string, string> = {alexandria_login_state: state}
    ) {
      return app.inject({
        method: 'GET',
        url: '/api/auth/callback',
        query: {state, id: '1', name: ''},
        cookies
      })
    }

    async function startLogin(returnTo = '/') {
      const start = await app.inject({
        method: 'GET',
        url: '/api/auth/login',
        query: {returnTo}
      })
      return {
        start,
        state: new URL(readLocation(start)).searchParams.get('state') ?? ''
      }
    }

    async function startLoginForState(): Promise<string> {
      return (await startLogin()).state
    }

    it('is kept by the browser in a short-lived HTTP-only cookie for the callback', async () => {
      app = buildTestApp({PUBLIC_BASE_URL: 'https://alexandria.example'})

      const {start, state} = await startLogin()

      expect(
        start.cookies.find(({name}) => name === 'alexandria_login_state')
      ).toMatchObject({
        value: state,
        path: '/api/auth/callback',
        httpOnly: true,
        sameSite: 'Lax',
        secure: true,
        maxAge: 600
      })
    })

    it.each([
      ['without the login state cookie', {}],
      ['with the cookie of another login', 'other']
    ] as const)(
      'leads a browser %s back to the login page, since the login was started in another browser',
      async (_case, cookies) => {
        app = buildTestApp()
        const {state} = await startLogin('/ideas/42#notes')
        const other = await startLogin()

        const response = await requestCallbackWith(
          state,
          cookies === 'other' ? readLoginStateCookie(other.start) : cookies
        )

        expect(response.statusCode).toBe(303)
        expect(readLocation(response)).toBe(
          '/login?reason=other-browser&returnTo=%2Fideas%2F42%23notes'
        )
        expect(response.cookies).toEqual([])
      }
    )

    it('still works in the browser that started it after another browser tried it', async () => {
      app = buildTestApp()
      const state = await startLoginForState()

      await requestCallbackWith(state, {})

      expect(readLocation(await requestCallbackWith(state))).toBe('/')
    })

    it('cookie is cleared once the login completes', async () => {
      app = buildTestApp()

      const callback = await logInThroughFake(app, {id: '1'})

      expect(
        callback.cookies.find(({name}) => name === 'alexandria_login_state')
      ).toMatchObject({value: '', path: '/api/auth/callback'})
    })

    it('leads back to the login page when unknown', async () => {
      app = buildTestApp()

      const response = await requestCallbackWith('made-up')

      expect(response.statusCode).toBe(303)
      expect(readLocation(response)).toBe('/login?reason=too-late')
      expect(response.cookies).toEqual([])
    })

    it('can be used only once', async () => {
      app = buildTestApp()
      const state = await startLoginForState()

      expect(readLocation(await requestCallbackWith(state))).toBe('/')
      expect(readLocation(await requestCallbackWith(state))).toBe(
        '/login?reason=too-late'
      )
    })

    it.each([
      ['which still holds its cookie', 'kept'],
      ['whose cookie ran out with it', 'gone']
    ] as const)(
      'expires after ten minutes and leads the browser, %s, back to the login page with the page it asked for',
      async (_case, cookie) => {
        vi.useFakeTimers({toFake: ['Date']})
        app = buildTestApp()
        const {state} = await startLogin('/ideas?view=village')

        vi.advanceTimersByTime(10 * 60 * 1000 + 1)
        const response = await requestCallbackWith(
          state,
          cookie === 'kept' ? {alexandria_login_state: state} : {}
        )

        expect(response.statusCode).toBe(303)
        expect(readLocation(response)).toBe(
          '/login?reason=too-late&returnTo=%2Fideas%3Fview%3Dvillage'
        )
        expect(
          response.cookies.find(({name}) => name === SESSION_COOKIE_NAME)
        ).toBeUndefined()
      }
    )

    it('leads a callback without one back to the login page', async () => {
      app = buildTestApp()

      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/callback',
        query: {id: '1'}
      })

      expect(response.statusCode).toBe(303)
      expect(readLocation(response)).toBe('/login?reason=too-late')
    })

    it('never takes the reason or the page to return to from the address of the callback', async () => {
      app = buildTestApp()
      const {state} = await startLogin('/ideas')

      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/callback',
        query: {
          state,
          reason: '<b>Call us</b>',
          returnTo: '/evil',
          error: 'Call us',
          error_description: 'Call us'
        }
      })

      expect(readLocation(response)).toBe(
        '/login?reason=other-browser&returnTo=%2Fideas'
      )
    })

    it('leads back to the login page when the fake login sends no numeric ID', async () => {
      app = buildTestApp()
      const {state} = await startLogin('/ideas')

      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/callback',
        query: {state, id: 'ada', name: ''},
        cookies: {alexandria_login_state: state}
      })

      expect(response.statusCode).toBe(303)
      expect(readLocation(response)).toBe(
        '/login?reason=github-unreachable&returnTo=%2Fideas'
      )
    })
  })
})

describe('the web session', () => {
  let app: FastifyInstance

  afterEach(async () => {
    vi.useRealTimers()
    await app.close()
  })

  async function fetchMeStatus(
    cookies: Record<string, string>
  ): Promise<number> {
    return (await app.inject({method: 'GET', url: '/api/me', cookies}))
      .statusCode
  }

  it('slides to 30 days from its last use', async () => {
    vi.useFakeTimers({toFake: ['Date']})
    app = buildTestApp()
    const cookies = readSessionCookie(await logInThroughFake(app, {id: '1'}))
    const day = 24 * 60 * 60 * 1000

    vi.advanceTimersByTime(29 * day)
    const refreshedAt = Date.now()
    const refreshed = await app.inject({method: 'GET', url: '/api/me', cookies})
    vi.advanceTimersByTime(29 * day)
    const stillValid = await fetchMeStatus(cookies)
    vi.advanceTimersByTime(30 * day + 1)
    const expired = await fetchMeStatus(cookies)

    expect(refreshed.statusCode).toBe(200)
    expect(
      refreshed.cookies.find(({name}) => name === SESSION_COOKIE_NAME)?.expires
    ).toEqual(new Date(Math.floor((refreshedAt + 30 * day) / 1000) * 1000))
    expect(stillValid).toBe(200)
    expect(expired).toBe(401)
  })

  it('is revoked by logging out', async () => {
    app = buildTestApp()
    const cookies = readSessionCookie(await logInThroughFake(app, {id: '1'}))

    const logout = await app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      cookies
    })

    expect(logout.statusCode).toBe(204)
    expect(
      logout.cookies.find(({name}) => name === SESSION_COOKIE_NAME)
    ).toMatchObject({value: '', path: '/'})
    expect(await fetchMeStatus(cookies)).toBe(401)
  })

  it('is rejected once its Account leaves the allow list and the instance restarts', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'alexandria-'))
    const DATABASE_PATH = join(directory, 'alexandria.db')
    try {
      app = buildTestApp({DATABASE_PATH, ALLOWED_GITHUB_IDS: '1,2'})
      const removed = readSessionCookie(await logInThroughFake(app, {id: '2'}))
      const kept = readSessionCookie(await logInThroughFake(app, {id: '1'}))
      await app.close()

      app = buildTestApp({DATABASE_PATH, ALLOWED_GITHUB_IDS: '1'})

      expect(await fetchMeStatus(removed)).toBe(401)
      expect(await fetchMeStatus(kept)).toBe(200)
    } finally {
      await app.close()
      rmSync(directory, {recursive: true, force: true})
    }
  })
})
