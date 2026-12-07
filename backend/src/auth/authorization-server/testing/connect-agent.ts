import {connectInteractionSchema} from '@alexandria/common/connect-interaction-schema'
import {connectRedirectSchema} from '@alexandria/common/connect-redirect-schema'
import type {FastifyInstance} from 'fastify'
import {createBrowser} from '../../../shared/testing/create-browser.ts'
import {location} from '../../../shared/testing/location.ts'
import {TEST_ORIGIN} from '../../../shared/testing/test-origin.ts'
import {authorizationRequest} from './authorization-request.ts'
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
  const client = registration.json<RegisteredClient>()
  const browser = createBrowser(app)
  const loginStart = await browser.request('/api/auth/login')
  const fakePage = new URL(location(loginStart))
  await browser.request(fakePage.href)
  await browser.request(
    `/api/auth/callback?${new URLSearchParams({
      state: fakePage.searchParams.get('state') ?? '',
      id: accountId,
      name: displayName
    }).toString()}`
  )

  const request = authorizationRequest(client)
  const leavesTheApp = (url: URL) =>
    url.origin !== TEST_ORIGIN || url.pathname.startsWith('/connect/')
  let next = await browser.follow(
    await browser.request(request.url),
    leavesTheApp
  )
  while (next.pathname.startsWith('/connect/')) {
    const interaction = await browser.request(
      `${next.pathname}/api/interaction`
    )
    const answer =
      connectInteractionSchema.parse(interaction.json()).prompt === 'login'
        ? await browser.request(`${next.pathname}/api/login`, {method: 'POST'})
        : await browser.request(`${next.pathname}/api/consent`, {
            method: 'POST',
            json: {decision: 'allow'}
          })
    const {redirectTo} = connectRedirectSchema.parse(answer.json())
    next = await browser.follow(await browser.request(redirectTo), leavesTheApp)
  }
  const token = await exchangeCode(
    app,
    client,
    next.searchParams.get('code') ?? '',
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
