import {generateKeyPairSync} from 'node:crypto'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {buildApp, type BuildAppOptions} from './app.ts'
import {parseConfig} from './config.ts'

/** The signing key every test app is configured with. */
export const testSigningKey = generateKeyPairSync('rsa', {
  modulusLength: 2048,
}).privateKey

const encodedTestSigningKey = Buffer.from(
  testSigningKey.export({type: 'pkcs8', format: 'pem'}),
).toString('base64')

export function buildTestApp(
  env: Record<string, string | undefined> = {},
  options: BuildAppOptions = {}
): FastifyInstance {
  return buildApp(
    parseConfig({
      LOG_LEVEL: 'silent',
      DATABASE_PATH: ':memory:',
      PUBLIC_BASE_URL: 'http://localhost:8080',
      ALLOWED_GITHUB_IDS: '1',
      AUTH_PROVIDER: 'fake',
      COOKIE_SECRET: 'test-cookie-secret-that-is-long-enough',
      OIDC_SIGNING_KEY: encodedTestSigningKey,
      ...env,
    }),
    options
  )
}

interface FakeLogin {
  id: string
  name?: string
  returnTo?: string
}

export async function logInThroughFake(
  app: FastifyInstance,
  {id, name = '', returnTo = '/'}: FakeLogin
): Promise<LightMyRequestResponse> {
  const start = await app.inject({
    method: 'GET',
    url: '/api/auth/login',
    query: {returnTo}
  })
  const fakePage = new URL(location(start))
  const page = await app.inject({
    method: 'GET',
    url: fakePage.pathname + fakePage.search
  })
  if (page.statusCode !== 200) {
    throw new Error(`The fake login page answered ${String(page.statusCode)}`)
  }
  return app.inject({
    method: 'GET',
    url: '/api/auth/callback',
    query: {state: fakePage.searchParams.get('state') ?? '', id, name},
    cookies: loginStateCookie(start)
  })
}

export function loginStateCookie(response: LightMyRequestResponse): {
  alexandria_login_state: string
} {
  const cookie = response.cookies.find(
    ({name}) => name === 'alexandria_login_state'
  )
  if (cookie === undefined) {
    throw new Error('The response set no login state cookie')
  }
  return {alexandria_login_state: cookie.value}
}

export function location(response: LightMyRequestResponse): string {
  const {location} = response.headers
  if (typeof location !== 'string') {
    throw new Error(
      `Expected a redirect, got ${String(response.statusCode)}: ${response.body}`
    )
  }
  return location
}

export function sessionCookie(response: LightMyRequestResponse): {
  alexandria_session: string
} {
  const cookie = response.cookies.find(
    ({name}) => name === 'alexandria_session'
  )
  if (cookie === undefined) {
    throw new Error('The response set no session cookie')
  }
  return {alexandria_session: cookie.value}
}
