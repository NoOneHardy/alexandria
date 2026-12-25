import {createHash, randomBytes} from 'node:crypto'
import {expect, type APIRequestContext} from '@playwright/test'
import {e2eOrigin} from './e2e-origin.ts'

const E2E_AGENT_CALLBACK = `${e2eOrigin}/e2e-agent-callback`

interface AuthorizationRequest {
  url: string
  clientId: string
  redirectUri: string
  codeVerifier: string
}

// The Agent returns to this device unless the test names another address.
// `agentName: null` registers it without a name.
export async function createAuthorizationRequest(
  request: APIRequestContext,
  {
    agentName = 'E2E Agent',
    redirectUri = E2E_AGENT_CALLBACK
  }: {agentName?: string | null; redirectUri?: string} = {}
): Promise<AuthorizationRequest> {
  const registration = await request.post('/oauth/register', {
    data: {
      ...(agentName === null ? {} : {client_name: agentName}),
      redirect_uris: [redirectUri],
      token_endpoint_auth_method: 'none'
    }
  })
  expect(registration.status()).toBe(201)
  const {client_id} = (await registration.json()) as {client_id: string}
  const codeVerifier = randomBytes(32).toString('base64url')
  const query = new URLSearchParams({
    client_id,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: 'mcp',
    state: 'e2e',
    code_challenge: createHash('sha256')
      .update(codeVerifier)
      .digest('base64url'),
    code_challenge_method: 'S256',
    resource: `${e2eOrigin}/mcp`
  })
  return {
    url: `/oauth/authorize?${query.toString()}`,
    clientId: client_id,
    redirectUri,
    codeVerifier
  }
}
