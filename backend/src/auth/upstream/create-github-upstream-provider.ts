import {z} from 'zod'
import type {UpstreamIdentity} from '../../accounts/index.ts'
import {UpstreamLoginCancelledError} from './errors/upstream-login-cancelled.error.ts'
import {UpstreamLoginFailedError} from './errors/upstream-login-failed.error.ts'
import {UpstreamLoginTooLateError} from './errors/upstream-login-too-late.error.ts'
import type {UpstreamProvider} from './models/upstream-provider.ts'

interface GitHubOAuthApp {
  clientId: string
  clientSecret: string
}

const callbackQuerySchema = z.union([
  z.object({code: z.string().min(1)}),
  z.object({error: z.string(), error_description: z.string().optional()})
])

const accessTokenResponseSchema = z.union([
  z.object({access_token: z.string().min(1)}),
  z.object({error: z.string(), error_description: z.string().optional()})
])

const userSchema = z.object({
  id: z.number().int().positive(),
  login: z.string(),
  name: z.string().nullable(),
  avatar_url: z.string().nullable()
})

export function createGitHubUpstreamProvider(
  {clientId, clientSecret}: GitHubOAuthApp,
  fetch: typeof globalThis.fetch
): UpstreamProvider {
  async function requestJson<T>(
    url: string,
    init: RequestInit,
    schema: z.ZodType<T>
  ): Promise<T> {
    let response: Response
    let body: unknown
    try {
      response = await fetch(url, init)
      body = response.ok ? await response.json() : null
    } catch (error) {
      throw new UpstreamLoginFailedError('GitHub could not be reached', {
        cause: error
      })
    }
    const result = schema.safeParse(body)
    if (!result.success) {
      throw new UpstreamLoginFailedError(
        `GitHub answered ${url} unexpectedly with ${String(response.status)}`
      )
    }
    return result.data
  }

  async function exchangeCode(
    code: string,
    callbackUrl: string,
    codeVerifier: string
  ): Promise<string> {
    const result = await requestJson(
      'https://github.com/login/oauth/access_token',
      {
        method: 'POST',
        headers: {accept: 'application/json'},
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: callbackUrl,
          code_verifier: codeVerifier
        })
      },
      accessTokenResponseSchema
    )
    if ('error' in result) {
      if (result.error === 'bad_verification_code') {
        throw new UpstreamLoginTooLateError(
          'GitHub no longer takes the code: it ran out or was used'
        )
      }
      throw new UpstreamLoginFailedError(
        `GitHub refused the code: ${result.error_description ?? result.error}`
      )
    }
    return result.access_token
  }

  async function fetchUser(accessToken: string): Promise<UpstreamIdentity> {
    const user = await requestJson(
      'https://api.github.com/user',
      {
        headers: {
          accept: 'application/vnd.github+json',
          authorization: `Bearer ${accessToken}`,
          'user-agent': 'Alexandria',
          'x-github-api-version': '2022-11-28'
        }
      },
      userSchema
    )
    return {
      provider: 'github',
      subject: String(user.id),
      login: user.login,
      name: user.name,
      avatarUrl: user.avatar_url
    }
  }

  return {
    buildAuthorizationUrl({state, callbackUrl, codeChallenge}) {
      const url = new URL('https://github.com/login/oauth/authorize')
      url.searchParams.set('client_id', clientId)
      url.searchParams.set('redirect_uri', callbackUrl)
      url.searchParams.set('state', state)
      url.searchParams.set('code_challenge', codeChallenge)
      url.searchParams.set('code_challenge_method', 'S256')
      return url.href
    },

    async identify({query, callbackUrl, codeVerifier}) {
      const callback = callbackQuerySchema.safeParse(query)
      if (!callback.success) {
        throw new UpstreamLoginFailedError('GitHub sent no authorization code')
      }
      if ('error' in callback.data) {
        if (callback.data.error === 'access_denied') {
          throw new UpstreamLoginCancelledError(
            'The person cancelled the login at GitHub'
          )
        }
        throw new UpstreamLoginFailedError(
          `GitHub refused the login: ${callback.data.error_description ?? callback.data.error}`
        )
      }
      return fetchUser(
        await exchangeCode(callback.data.code, callbackUrl, codeVerifier)
      )
    }
  }
}
