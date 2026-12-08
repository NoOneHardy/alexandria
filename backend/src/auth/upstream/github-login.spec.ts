import {accountSchema} from '@alexandria/common/account-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import {createHash} from 'node:crypto'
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

interface CallbackQuery {
  code?: string
  error?: string
}

interface FakeGitHub {
  fetch: typeof fetch
  approveLogin(authorizeUrl: string, code: string): void
}

// Stands in for GitHub's OAuth and REST endpoints: each authorization code is
// issued for one user, only to the OAuth app in `githubEnv`, and only to the
// login whose PKCE challenge it was approved for.
function createFakeGitHub(usersByCode: Record<string, GitHubUser>): FakeGitHub {
  const usersByToken = new Map<string, GitHubUser>()
  const challengesByCode = new Map<string, string>()
  return {
    approveLogin(authorizeUrl, code) {
      const authorizeParameters = new URL(authorizeUrl).searchParams
      const challenge = authorizeParameters.get('code_challenge')
      if (
        challenge !== null &&
        authorizeParameters.get('code_challenge_method') === 'S256'
      ) {
        challengesByCode.set(code, challenge)
      }
    },
    fetch: async (input, init) => {
      const request = new Request(input, init)
      if (
        request.method === 'POST' &&
        request.url === 'https://github.com/login/oauth/access_token'
      ) {
        const body = new URLSearchParams(await request.text())
        const code = body.get('code') ?? ''
        const user = usersByCode[code]
        const verifier = body.get('code_verifier')
        if (
          body.get('client_id') !== githubEnv.GITHUB_CLIENT_ID ||
          body.get('client_secret') !== githubEnv.GITHUB_CLIENT_SECRET ||
          body.get('redirect_uri') !==
            'https://alexandria.example/api/auth/callback' ||
          verifier === null ||
          createHash('sha256').update(verifier).digest('base64url') !==
            challengesByCode.get(code) ||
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
}

const ada: GitHubUser = {
  id: 583231,
  login: 'octocat',
  name: 'Ada Lovelace',
  avatar_url: 'https://avatars.githubusercontent.com/u/583231?v=4'
}

describe('web login through GitHub', () => {
  let app: FastifyInstance
  let github: FakeGitHub

  afterEach(async () => {
    await app.close()
  })

  function buildAppWithGitHub(
    usersByCode: Record<string, GitHubUser>,
    env = githubEnv
  ) {
    github = createFakeGitHub(usersByCode)
    app = buildTestApp(env, {fetch: github.fetch})
  }

  it('sends the browser to GitHub with the client ID, callback URL, state and PKCE challenge', async () => {
    app = buildTestApp(githubEnv)

    const start = await app.inject({method: 'GET', url: '/api/auth/login'})

    expect(start.statusCode).toBe(303)
    const authorize = new URL(readLocation(start))
    expect(authorize.origin + authorize.pathname).toBe(
      'https://github.com/login/oauth/authorize'
    )
    const {state, code_challenge, ...parameters} = Object.fromEntries(
      authorize.searchParams
    )
    expect(parameters).toEqual({
      client_id: 'Ov23liTestClient',
      redirect_uri: 'https://alexandria.example/api/auth/callback',
      code_challenge_method: 'S256'
    })
    expect(state).toMatch(/^[\w-]{40,}$/)
    expect(code_challenge).toMatch(/^[\w-]{43}$/)
  })

  it('creates a fresh PKCE challenge for every login', async () => {
    app = buildTestApp(githubEnv)

    const challenges = await Promise.all(
      [1, 2].map(async () => {
        const start = await app.inject({method: 'GET', url: '/api/auth/login'})
        return new URL(readLocation(start)).searchParams.get('code_challenge')
      })
    )

    expect(challenges[0]).not.toBe(challenges[1])
  })

  async function startLogin(returnTo = '/') {
    return app.inject({
      method: 'GET',
      url: '/api/auth/login',
      query: {returnTo}
    })
  }

  async function returnFromGitHub(
    start: Awaited<ReturnType<typeof startLogin>>,
    callbackQuery: CallbackQuery
  ) {
    const state = new URL(readLocation(start)).searchParams.get('state') ?? ''
    return app.inject({
      method: 'GET',
      url: '/api/auth/callback',
      query: {...callbackQuery, state},
      cookies: readLoginStateCookie(start)
    })
  }

  async function logInThroughGitHub(
    callbackQuery: CallbackQuery,
    returnTo = '/'
  ) {
    const start = await startLogin(returnTo)
    if (callbackQuery.code !== undefined) {
      github.approveLogin(readLocation(start), callbackQuery.code)
    }
    return returnFromGitHub(start, callbackQuery)
  }

  async function fetchMe(cookies: Record<string, string>) {
    const response = await app.inject({method: 'GET', url: '/api/me', cookies})
    expect(response.statusCode).toBe(200)
    return accountSchema.parse(response.json())
  }

  it('logs an allowed GitHub user in with their name and avatar', async () => {
    buildAppWithGitHub({'code-ada': ada})

    const callback = await logInThroughGitHub({code: 'code-ada'}, '/ideas')

    expect(callback.statusCode).toBe(303)
    expect(readLocation(callback)).toBe('/ideas')
    expect(await fetchMe(readSessionCookie(callback))).toMatchObject({
      displayName: 'Ada Lovelace',
      avatarUrl: 'https://avatars.githubusercontent.com/u/583231?v=4'
    })
  })

  it('falls back to the GitHub login when the user has no name', async () => {
    buildAppWithGitHub({'code-ada': {...ada, name: null}})

    const callback = await logInThroughGitHub({code: 'code-ada'})

    expect((await fetchMe(readSessionCookie(callback))).displayName).toBe(
      'octocat'
    )
  })

  it('matches the allow list against the numeric ID, never the username', async () => {
    buildAppWithGitHub(
      {'code-impostor': {...ada, id: 7, login: '583231'}},
      {...githubEnv, ALLOWED_GITHUB_IDS: '583231'}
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
    buildAppWithGitHub({'code-ada': ada})

    const callback = await logInThroughGitHub(callbackQuery)

    expect(callback.cookies).toEqual([])
    expect(problemDetailsSchema.parse(callback.json())).toMatchObject({
      status: 502,
      title: 'Login failed'
    })
  })

  it('refuses a code GitHub issued to another login', async () => {
    buildAppWithGitHub({'code-ada': ada})
    const victimStart = await startLogin()
    github.approveLogin(readLocation(victimStart), 'code-ada')

    const callback = await returnFromGitHub(await startLogin(), {
      code: 'code-ada'
    })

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

    const callback = await returnFromGitHub(await startLogin(), {
      code: 'code-ada'
    })

    expect(callback.cookies).toEqual([])
    expect(problemDetailsSchema.parse(callback.json())).toMatchObject({
      status: 502,
      title: 'Login failed'
    })
  })
})
