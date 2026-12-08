import type {FastifyInstance} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../../app/testing/build-test-app.ts'
import {testSigningKey} from '../../../app/testing/test-signing-key.ts'
import {TEST_ORIGIN} from '../../../shared/testing/test-origin.ts'
import {MCP_SCOPE} from '../mcp-scope.ts'

describe('the authorization server metadata', () => {
  let app: FastifyInstance

  beforeEach(() => {
    app = buildTestApp()
  })

  afterEach(async () => {
    await app.close()
  })

  it('describes the server at the RFC 8414 location', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/.well-known/oauth-authorization-server'
    })

    expect(response.statusCode).toBe(200)
    const metadata: Record<string, unknown> = response.json()
    expect(metadata).toMatchObject({
      issuer: TEST_ORIGIN,
      authorization_endpoint: `${TEST_ORIGIN}/oauth/authorize`,
      token_endpoint: `${TEST_ORIGIN}/oauth/token`,
      registration_endpoint: `${TEST_ORIGIN}/oauth/register`,
      revocation_endpoint: `${TEST_ORIGIN}/oauth/revoke`,
      jwks_uri: `${TEST_ORIGIN}/oauth/jwks`,
      response_types_supported: ['code'],
      code_challenge_methods_supported: ['S256'],
      scopes_supported: [MCP_SCOPE]
    })
    expect(metadata).not.toHaveProperty('dpop_signing_alg_values_supported')
    expect(metadata).not.toHaveProperty('userinfo_endpoint')
  })

  it('serves only the configured signing key, never development keys', async () => {
    const response = await app.inject({method: 'GET', url: '/oauth/jwks'})

    expect(response.statusCode).toBe(200)
    const {keys} = response.json<{keys: {kty: string; n: string}[]}>()
    expect(keys).toHaveLength(1)
    expect(keys[0]).toMatchObject({
      kty: 'RSA',
      n: testSigningKey.export({format: 'jwk'}).n
    })
    expect(keys[0]).not.toHaveProperty('d')
  })

  it.each([
    '/.well-known/oauth-protected-resource',
    '/.well-known/oauth-protected-resource/mcp'
  ])(
    'describes the MCP endpoint as a protected resource at %s',
    async (url) => {
      const response = await app.inject({method: 'GET', url})

      expect(response.statusCode).toBe(200)
      expect(response.json()).toEqual({
        resource: `${TEST_ORIGIN}/mcp`,
        authorization_servers: [TEST_ORIGIN],
        scopes_supported: [MCP_SCOPE],
        bearer_methods_supported: ['header']
      })
    }
  )
})
