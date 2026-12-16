import type {FastifyInstance} from 'fastify'
import {createBrowser} from '../../../shared/testing/create-browser.ts'
import {logInOnTheWeb} from '../../testing/log-in-on-the-web.ts'
import {authorizeInBrowser} from './authorize-in-browser.ts'
import {createAuthorizationRequest} from './create-authorization-request.ts'
import {exchangeCode} from './exchange-code.ts'
import {registerClient} from './register-client.ts'
import type {RegisteredClient} from './registered-client.ts'

interface AgentConnection {
  metadata?: Record<string, unknown>
  accountId?: string
  displayName?: string
}

interface ConnectedAgent {
  client: RegisteredClient
  accessToken: string
  refreshToken: string
}

export async function connectAgent(
  app: FastifyInstance,
  {
    metadata = {client_name: 'Claude'},
    accountId = '1',
    displayName = 'Ada'
  }: AgentConnection = {}
): Promise<ConnectedAgent> {
  const registration = await registerClient(app, {
    redirect_uris: ['https://claude.ai/api/mcp/auth_callback'],
    ...metadata
  })
  if (registration.statusCode !== 201) {
    throw new Error(`The registration endpoint answered ${registration.body}`)
  }
  const client = registration.json<RegisteredClient>()
  const browser = createBrowser(app)
  await logInOnTheWeb(browser, accountId, displayName)
  const request = createAuthorizationRequest(client)
  const {leftFor} = await authorizeInBrowser(browser, request.url)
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
  return {client, accessToken: access_token, refreshToken: refresh_token}
}
