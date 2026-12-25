import {mkdtemp, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgent} from '../../auth/authorization-server/testing/connect-agent.ts'
import {forgeAccessTokenScope} from '../../auth/authorization-server/testing/forge-access-token-scope.ts'
import {refreshTokens} from '../../auth/authorization-server/testing/refresh-tokens.ts'
import {revokeToken} from '../../auth/authorization-server/testing/revoke-token.ts'
import {MCP_SCOPE} from '../../auth/index.ts'
import {TEST_ORIGIN} from '../../shared/testing/test-origin.ts'
import {connectMcpClient} from '../testing/connect-mcp-client.ts'
import {listToolsOverHttp} from '../testing/list-tools-over-http.ts'

let app: FastifyInstance
const temporaryDirectories: string[] = []

afterEach(async () => {
  vi.useRealTimers()
  await app.close()
  for (const directory of temporaryDirectories.splice(0)) {
    await rm(directory, {recursive: true})
  }
})

describe('whoami', () => {
  it('returns the Account and the Agent the connection acts as', async () => {
    app = buildTestApp()
    const {client, accessToken} = await connectAgent(app, {
      metadata: {client_name: 'Claude'},
      displayName: 'Ada'
    })
    const mcp = await connectMcpClient(app, accessToken)

    const result = await mcp.callTool({name: 'whoami', arguments: {}})

    const {account, agent} = whoamiOutputSchema.parse(result.structuredContent)
    expect(account.displayName).toBe('Ada')
    expect(agent).toEqual({clientId: client.client_id, name: 'Claude'})
    await mcp.close()
  })

  it.each([{}, {client_name: '   '}])(
    'names an Agent registered with %o an unnamed agent',
    async (metadata) => {
      app = buildTestApp()
      const {accessToken} = await connectAgent(app, {metadata})
      const mcp = await connectMcpClient(app, accessToken)

      const result = await mcp.callTool({name: 'whoami', arguments: {}})

      expect(
        whoamiOutputSchema.parse(result.structuredContent).agent.name
      ).toBe('Unnamed agent')
      await mcp.close()
    }
  )
})

describe('/mcp', () => {
  it('runs statelessly, without an MCP session', async () => {
    app = buildTestApp()
    const {accessToken} = await connectAgent(app)

    const response = await listToolsOverHttp(app, `Bearer ${accessToken}`)

    expect(response.statusCode).toBe(200)
    expect(response.headers['mcp-session-id']).toBeUndefined()
    expect(response.body).toContain('whoami')
  })

  it('names the limits when a request is too large for even the tool to answer', async () => {
    app = buildTestApp()
    const {accessToken} = await connectAgent(app)

    const response = await postTooLargeRequest({
      authorization: `Bearer ${accessToken}`
    })

    expect(response.statusCode).toBe(413)
    expect(response.body).toContain('5 MiB')
    expect(response.body).toContain('2 MiB')
  })

  it('refuses a request without a token before it reads the body', async () => {
    app = buildTestApp()

    expectChallenge(await postTooLargeRequest())
  })

  it('points a request without a token at the protected resource metadata', async () => {
    app = buildTestApp()

    const response = await listToolsOverHttp(app)

    expectChallenge(response)
    await expect(connectMcpClient(app, undefined)).rejects.toThrow()
  })

  it('rejects an expired token', async () => {
    app = buildTestApp()
    const {accessToken} = await connectAgent(app)
    vi.useFakeTimers({toFake: ['Date'], now: Date.now() + 61 * 60 * 1000})

    expectChallenge(await listToolsOverHttp(app, `Bearer ${accessToken}`))
    await expect(connectMcpClient(app, accessToken)).rejects.toThrow()
  })

  it('rejects a revoked token', async () => {
    app = buildTestApp()
    const {client, accessToken} = await connectAgent(app)

    expect((await revokeToken(app, client, accessToken)).statusCode).toBe(200)

    expectChallenge(await listToolsOverHttp(app, `Bearer ${accessToken}`))
  })

  it('rejects the tokens of a grant revoked by reusing a refresh token', async () => {
    app = buildTestApp()
    const {client, refreshToken} = await connectAgent(app)
    const refreshed = await refreshTokens(app, client, refreshToken)
    const {access_token} = refreshed.json<{access_token: string}>()
    expect(
      (await listToolsOverHttp(app, `Bearer ${access_token}`)).statusCode
    ).toBe(200)

    const reuse = await refreshTokens(app, client, refreshToken)

    expect(reuse.statusCode).toBe(400)
    expect(reuse.json()).toMatchObject({error: 'invalid_grant'})
    expectChallenge(await listToolsOverHttp(app, `Bearer ${access_token}`))
  })

  it('rejects the original access token of a grant revoked by reusing a refresh token', async () => {
    app = buildTestApp()
    const {client, accessToken, refreshToken} = await connectAgent(app)
    await refreshTokens(app, client, refreshToken)
    expect(
      (await listToolsOverHttp(app, `Bearer ${accessToken}`)).statusCode
    ).toBe(200)

    await refreshTokens(app, client, refreshToken)

    expectChallenge(await listToolsOverHttp(app, `Bearer ${accessToken}`))
  })

  it('rejects an unknown token', async () => {
    app = buildTestApp()

    expectChallenge(await listToolsOverHttp(app, 'Bearer not-a-token'))
  })

  it('rejects a token without the mcp scope', async () => {
    const databasePath = await createTemporaryDatabasePath()
    app = buildTestApp({DATABASE_PATH: databasePath})
    const {accessToken} = await connectAgent(app)
    await app.close()
    forgeAccessTokenScope(databasePath, accessToken, 'other')
    app = buildTestApp({DATABASE_PATH: databasePath})

    expectChallenge(await listToolsOverHttp(app, `Bearer ${accessToken}`))
  })

  it('rejects a token issued for another resource', async () => {
    const databasePath = await createTemporaryDatabasePath()
    app = buildTestApp({DATABASE_PATH: databasePath})
    const {accessToken} = await connectAgent(app)
    await app.close()
    app = buildTestApp({
      DATABASE_PATH: databasePath,
      PUBLIC_BASE_URL: 'http://alexandria.example'
    })

    const response = await listToolsOverHttp(app, `Bearer ${accessToken}`)

    expectChallenge(response, 'http://alexandria.example')
    expect(
      parseChallengeParameters(String(response.headers['www-authenticate']))
    ).toMatchObject({
      error_description: 'The access token is not meant for /mcp'
    })
  })

  it('rejects the tokens of an Account removed from the allow list after a restart', async () => {
    const databasePath = await createTemporaryDatabasePath()
    app = buildTestApp({DATABASE_PATH: databasePath, ALLOWED_GITHUB_IDS: '1,2'})
    const {accessToken} = await connectAgent(app, {accountId: '2'})
    expect(
      (await listToolsOverHttp(app, `Bearer ${accessToken}`)).statusCode
    ).toBe(200)
    await app.close()
    app = buildTestApp({DATABASE_PATH: databasePath, ALLOWED_GITHUB_IDS: '1'})

    expectChallenge(await listToolsOverHttp(app, `Bearer ${accessToken}`))
  })
})

async function postTooLargeRequest(
  headers: Record<string, string> = {}
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: '/mcp',
    headers: {'content-type': 'application/json', ...headers},
    payload: JSON.stringify({padding: 'a'.repeat(5 * 1024 * 1024)})
  })
}

async function createTemporaryDatabasePath(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'alexandria-mcp-'))
  temporaryDirectories.push(directory)
  return join(directory, 'alexandria.db')
}

function expectChallenge(
  response: LightMyRequestResponse,
  publicBaseUrl = TEST_ORIGIN
): void {
  expect(response.statusCode).toBe(401)
  const header = String(response.headers['www-authenticate'])
  expect(header).toMatch(/^Bearer /)
  expect(parseChallengeParameters(header)).toMatchObject({
    resource_metadata: `${publicBaseUrl}/.well-known/oauth-protected-resource/mcp`,
    scope: MCP_SCOPE
  })
}

function parseChallengeParameters(header: string): Record<string, string> {
  return Object.fromEntries(
    [...header.matchAll(/(\w+)="([^"]*)"/g)].map(
      ([, name = '', value = '']) => [name, value]
    )
  )
}
