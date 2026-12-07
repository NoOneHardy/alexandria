import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {listToolsOverHttp} from '../../mcp/testing/list-tools-over-http.ts'
import {MCP_SCOPE} from './mcp-scope.ts'
import {connectAgent} from './testing/connect-agent.ts'
import {refreshTokens} from './testing/refresh-tokens.ts'
import {revokeToken} from './testing/revoke-token.ts'

const DAY = 24 * 60 * 60 * 1000

let app: FastifyInstance

afterEach(async () => {
  vi.useRealTimers()
  await app.close()
})

interface TokenResponse {
  access_token: string
  refresh_token: string
}

describe('refreshing', () => {
  it('returns a new access token and a new refresh token', async () => {
    app = buildTestApp()
    const {client, accessToken, refreshToken} = await connectAgent(app)

    const response = await refreshTokens(app, client, refreshToken)

    expect(response.statusCode).toBe(200)
    const token = response.json<TokenResponse>()
    expect(token).toMatchObject({
      token_type: 'Bearer',
      expires_in: 3600,
      scope: MCP_SCOPE
    })
    expect(token.access_token).not.toBe(accessToken)
    expect(token.refresh_token).toMatch(/^[\w-]{40,}$/)
    expect(token.refresh_token).not.toBe(refreshToken)
    expect(
      (await listToolsOverHttp(app, `Bearer ${token.access_token}`)).statusCode
    ).toBe(200)
  })

  it('keeps an Agent connected as long as it refreshes within every 30 days', async () => {
    vi.useFakeTimers({toFake: ['Date']})
    app = buildTestApp()
    const {client, refreshToken} = await connectAgent(app)

    let current = refreshToken
    let accessToken = ''
    for (let refresh = 0; refresh < 3; refresh++) {
      vi.advanceTimersByTime(29 * DAY)
      const response = await refreshTokens(app, client, current)
      expect(response.statusCode).toBe(200)
      const token = response.json<TokenResponse>()
      current = token.refresh_token
      accessToken = token.access_token
    }

    expect(
      (await listToolsOverHttp(app, `Bearer ${accessToken}`)).statusCode
    ).toBe(200)
  })

  it('accepts a rotated refresh token for 30 days from its rotation', async () => {
    vi.useFakeTimers({toFake: ['Date']})
    app = buildTestApp()
    const {client, refreshToken} = await connectAgent(app)
    vi.advanceTimersByTime(20 * DAY)
    const rotated = (
      await refreshTokens(app, client, refreshToken)
    ).json<TokenResponse>().refresh_token

    vi.advanceTimersByTime(30 * DAY - 1000)
    const response = await refreshTokens(app, client, rotated)

    expect(response.statusCode).toBe(200)
  })

  it('refuses a refresh token unused for 30 days', async () => {
    vi.useFakeTimers({toFake: ['Date']})
    app = buildTestApp()
    const {client, refreshToken} = await connectAgent(app)
    vi.advanceTimersByTime(20 * DAY)
    const rotated = (
      await refreshTokens(app, client, refreshToken)
    ).json<TokenResponse>().refresh_token

    vi.advanceTimersByTime(30 * DAY + 1000)
    const response = await refreshTokens(app, client, rotated)

    expect(response.statusCode).toBe(400)
    expect(response.json()).toMatchObject({error: 'invalid_grant'})
  })

  it('revokes the grant when a consumed refresh token is reused', async () => {
    app = buildTestApp()
    const {client, refreshToken} = await connectAgent(app)
    const rotated = (
      await refreshTokens(app, client, refreshToken)
    ).json<TokenResponse>().refresh_token

    const reuse = await refreshTokens(app, client, refreshToken)
    const afterReuse = await refreshTokens(app, client, rotated)

    expect(reuse.statusCode).toBe(400)
    expect(reuse.json()).toMatchObject({error: 'invalid_grant'})
    expect(afterReuse.statusCode).toBe(400)
    expect(afterReuse.json()).toMatchObject({error: 'invalid_grant'})
  })
})

describe('revoking', () => {
  it('revokes a refresh token and its grant', async () => {
    app = buildTestApp()
    const {client, refreshToken} = await connectAgent(app)

    const revocation = await revokeToken(app, client, refreshToken)
    const response = await refreshTokens(app, client, refreshToken)

    expect(revocation.statusCode).toBe(200)
    expect(response.statusCode).toBe(400)
    expect(response.json()).toMatchObject({error: 'invalid_grant'})
  })

  it("leaves another client's token alone", async () => {
    app = buildTestApp()
    const {client, refreshToken} = await connectAgent(app)
    const {client: other} = await connectAgent(app)

    const revocation = await revokeToken(app, other, refreshToken)
    const response = await refreshTokens(app, client, refreshToken)

    expect(revocation.statusCode).toBe(200)
    expect(response.statusCode).toBe(200)
  })
})
