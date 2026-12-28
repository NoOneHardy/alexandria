import type {FastifyInstance} from 'fastify'
import {createBrowser} from '../../../shared/testing/create-browser.ts'
import {logInOnTheWeb} from '../../testing/log-in-on-the-web.ts'
import {getTokensInBrowser} from './get-tokens-in-browser.ts'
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
  const {accessToken, refreshToken} = await getTokensInBrowser(
    app,
    browser,
    client
  )
  return {client, accessToken, refreshToken}
}
