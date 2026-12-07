import {createHash, randomBytes} from 'node:crypto'
import {TEST_ORIGIN} from '../../../shared/testing/test-origin.ts'
import {MCP_SCOPE} from '../mcp-scope.ts'
import type {RegisteredClient} from './registered-client.ts'

export function createAuthorizationRequest(
  client: RegisteredClient,
  parameters: Record<string, string> = {}
) {
  const codeVerifier = randomBytes(32).toString('base64url')
  const query = new URLSearchParams({
    client_id: client.client_id,
    response_type: 'code',
    redirect_uri: client.redirect_uris[0] ?? '',
    scope: MCP_SCOPE,
    state: 'client-state',
    code_challenge: createHash('sha256')
      .update(codeVerifier)
      .digest('base64url'),
    code_challenge_method: 'S256',
    resource: `${TEST_ORIGIN}/mcp`,
    ...parameters
  })
  return {url: `/oauth/authorize?${query.toString()}`, codeVerifier}
}
