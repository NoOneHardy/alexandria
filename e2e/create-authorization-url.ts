import {createHash, randomBytes} from 'node:crypto'
import {expect, type APIRequestContext} from '@playwright/test'

const REDIRECT_URI = 'http://localhost:8080/e2e-agent-callback'

export async function createAuthorizationUrl(
  request: APIRequestContext
): Promise<string> {
  const registration = await request.post('/oauth/register', {
    data: {
      client_name: 'E2E Agent',
      redirect_uris: [REDIRECT_URI],
      token_endpoint_auth_method: 'none'
    }
  })
  expect(registration.status()).toBe(201)
  const {client_id} = (await registration.json()) as {client_id: string}
  const query = new URLSearchParams({
    client_id,
    response_type: 'code',
    redirect_uri: REDIRECT_URI,
    scope: 'mcp',
    state: 'e2e',
    code_challenge: createHash('sha256')
      .update(randomBytes(32).toString('base64url'))
      .digest('base64url'),
    code_challenge_method: 'S256',
    resource: 'http://localhost:8080/mcp'
  })
  return `/oauth/authorize?${query.toString()}`
}
