import type {ConnectInteraction} from '@alexandria/common/connect-interaction-schema'
import type {FastifyInstance} from 'fastify'
import type {Browser} from '../../../shared/testing/create-browser.ts'
import {authorizeInBrowser} from './authorize-in-browser.ts'
import {createAuthorizationRequest} from './create-authorization-request.ts'
import {exchangeCode} from './exchange-code.ts'
import type {RegisteredClient} from './registered-client.ts'

interface IssuedTokens {
  prompts: ConnectInteraction[]
  accessToken: string
  refreshToken: string
}

export async function getTokensInBrowser(
  app: FastifyInstance,
  browser: Browser,
  client: RegisteredClient
): Promise<IssuedTokens> {
  const request = createAuthorizationRequest(client)
  const {prompts, leftFor} = await authorizeInBrowser(browser, request.url)
  const token = await exchangeCode(
    app,
    client,
    leftFor.searchParams.get('code') ?? '',
    request.codeVerifier
  )
  if (token.statusCode !== 200) {
    throw new Error(`The token endpoint answered ${token.body}`)
  }
  const {access_token, refresh_token} = token.json<{
    access_token: string
    refresh_token: string
  }>()
  return {prompts, accessToken: access_token, refreshToken: refresh_token}
}
