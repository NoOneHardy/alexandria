import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {location} from '../../shared/testing/location.ts'
import {loginStateCookie} from './login-state-cookie.ts'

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
