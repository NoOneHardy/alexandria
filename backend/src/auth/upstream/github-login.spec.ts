import {accountSchema} from '@alexandria/common/account-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {readLocation} from '../../shared/testing/read-location.ts'
import {SESSION_COOKIE_NAME} from '../session-cookie-name.ts'
import {readLoginStateCookie} from '../testing/read-login-state-cookie.ts'
import {readSessionCookie} from '../testing/read-session-cookie.ts'

const githubEnv = {
  AUTH_PROVIDER: 'github',
  GITHUB_CLIENT_ID: 'Ov23liTestClient',
  GITHUB_CLIENT_SECRET: 'test-client-secret',
  PUBLIC_BASE_URL: 'https://alexandria.example',
  ALLOWED_GITHUB_IDS: '583231'
}

interface GitHubUser {
  id: number
  login: string
  name: string | null
  avatar_url: string
}

// Stands in for GitHub's OAuth and REST endpoints: each authorization code is
// issued for one user, and only to the OAuth app in `githubEnv`.
function createFakeGitHub(
  usersByCode: Record<string, GitHubUser>
): typeof fetch {
  const usersByToken = new Map<string, GitHubUser>()
  return async (input, init) => {
    const request = new Request(input, init)
    if (
      request.method === 'POST' &&
      request.url === 'https://github.com/login/oauth/access_token'
    ) {
      const body = new URLSearchParams(await request.text())
      const user = usersByCode[body.get('code') ?? '']
      if (
        body.get('client_id') !== githubEnv.GITHUB_CLIENT_ID ||
        body.get('client_secret') !== githubEnv.GITHUB_CLIENT_SECRET ||
        body.get('redirect_uri') !==
          'https://alexandria.example/api/auth/callback' ||
        request.headers.get('accept') !== 'application/json' ||
        user === undefined
      ) {
        return Response.json({
          error: 'bad_verification_code',
          error_description: 'The code passed is incorrect or expired.'
        })
      }
      const accessToken = `gho_${String(user.id)}`
      usersByToken.set(accessToken, user)
      return Response.json({
        access_token: accessToken,
        token_type: 'bearer',
        scope: ''
      })
    }
    if (
      request.method === 'GET' &&
      request.url === 'https://api.github.com/user'
    ) {
      const token = request.headers
        .get('authorization')
        ?.replace(/^Bearer /, '')
      const user = usersByToken.get(token ?? '')
      if (user === undefined || request.headers.get('user-agent') === null) {
        return Response.json({message: 'Bad credentials'}, {status: 401})
      }
      return Response.json({...user, email: null, type: 'User'})
    }
    return Response.json({message: 'Not Found'}, {status: 404})
  }
}

const ada: GitHubUser = {
  id: 583231,
  login: 'octocat',
  name: 'Ada Lovelace',
  avatar_url: 'https://avatars.githubusercontent.com/u/583231?v=4'
}

describe('web login through GitHub', () => {
  let app: FastifyInstance

  afterEach(async () => {
    await app.close()
  })

  it('sends the browser to GitHub with the client ID, callback URL and state', async () => {
    app = buildTestApp(githubEnv)

    const start = await app.inject({method: 'GET', url: '/api/auth/login'})

    expect(start.statusCode).toBe(303)
    const authorize = new URL(readLocation(start))
    expect(authorize.origin + authorize.pathname).toBe(
      'https://github.com/login/oauth/authorize'
    )
    const {state, ...parameters} = Object.fromEntries(authorize.searchParams)
    expect(parameters).toEqual({
      client_id: 'Ov23liTestClient',
      redirect_uri: 'https://alexandria.example/api/auth/callback'
    })
    expect(state).toMatch(/^[\w-]{40,}$/)
  })

  async function logInThroughGitHub(
    callbackQuery: Record<string, string>,
    returnTo = '/'
  ) {
    const start = await app.inject({
      method: 'GET',
      url: '/api/auth/login',
      query: {returnTo}
    })
    const state = new URL(readLocation(start)).searchParams.get('state') ?? ''
    return app.inject({
      method: 'GET',
      url: '/api/auth/callback',
      query: {...callbackQuery, state},
      cookies: readLoginStateCookie(start)
    })
  }

  async function fetchMe(cookies: Record<string, string>) {
    const response = await app.inject({method: 'GET', url: '/api/me', cookies})
    expect(response.statusCode).toBe(200)
    return accountSchema.parse(response.json())
  }

  it('logs an allowed GitHub user in with their name and avatar', async () => {
    app = buildTestApp(githubEnv, {fetch: createFakeGitHub({'code-ada': ada})})

    const callback = await logInThroughGitHub({code: 'code-ada'}, '/ideas')

    expect(callback.statusCode).toBe(303)
    expect(readLocation(callback)).toBe('/ideas')
    expect(await fetchMe(readSessionCookie(callback))).toMatchObject({
      displayName: 'Ada Lovelace',
      avatarUrl: 'https://avatars.githubusercontent.com/u/583231?v=4'
    })
  })

  it('falls back to the GitHub login when the user has no name', async () => {
    app = buildTestApp(githubEnv, {
      fetch: createFakeGitHub({'code-ada': {...ada, name: null}})
    })

    const callback = await logInThroughGitHub({code: 'code-ada'})

    expect((await fetchMe(readSessionCookie(callback))).displayName).toBe(
      'octocat'
    )
  })

  it('matches the allow list against the numeric ID, never the username', async () => {
    app = buildTestApp(
      {...githubEnv, ALLOWED_GITHUB_IDS: '583231'},
      {
        fetch: createFakeGitHub({
          'code-impostor': {...ada, id: 7, login: '583231'}
        })
      }
    )

    const callback = await logInThroughGitHub({code: 'code-impostor'})

    expect(readLocation(callback)).toBe('/not-allowed')
    expect(
      callback.cookies.find(({name}) => name === SESSION_COOKIE_NAME)
    ).toBeUndefined()
  })

  it.each([
    ['a code GitHub does not know', {code: 'code-unknown'}],
    ['a login the person denied', {error: 'access_denied'}],
    ['no code at all', {}]
  ])('refuses %s', async (_, callbackQuery) => {
    app = buildTestApp(githubEnv, {fetch: createFakeGitHub({'code-ada': ada})})

    const callback = await logInThroughGitHub(callbackQuery)

    expect(callback.cookies).toEqual([])
    expect(problemDetailsSchema.parse(callback.json())).toMatchObject({
      status: 502,
      title: 'Login failed'
    })
  })

  it('refuses the login when GitHub cannot be reached', async () => {
    app = buildTestApp(githubEnv, {
      fetch: () => Promise.reject(new TypeError('fetch failed'))
    })

    const callback = await logInThroughGitHub({code: 'code-ada'})

    expect(callback.cookies).toEqual([])
    expect(problemDetailsSchema.parse(callback.json())).toMatchObject({
      status: 502,
      title: 'Login failed'
    })
  })
})
