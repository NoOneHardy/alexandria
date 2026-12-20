import {createHash, randomBytes} from 'node:crypto'
import {expect, type APIRequestContext} from '@playwright/test'
import {e2eOrigin} from './e2e-origin.ts'

const redirectUri = `${e2eOrigin}/e2e-agent-callback`

interface AuthorizationRequest {
  url: string
  clientId: string
  redirectUri: string
  codeVerifier: string
}

export async function createAuthorizationRequest(
  request: APIRequestContext
): Promise<AuthorizationRequest> {
  const registration = await request.post('/oauth/register', {
    data: {
      client_name: 'E2E Agent',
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
