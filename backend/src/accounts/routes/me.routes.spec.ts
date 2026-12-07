import {accountSchema} from '@alexandria/common/account-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import {afterEach, describe, expect, it} from 'vitest'
import type {FastifyInstance} from 'fastify'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {SESSION_COOKIE_NAME} from '../../auth/index.ts'
import {logInThroughFake} from '../../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../../auth/testing/read-session-cookie.ts'

describe('GET /api/me', () => {
  let app: FastifyInstance

  afterEach(async () => {
    await app.close()
  })

  it('returns the logged-in Account', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1'})
    const cookies = readSessionCookie(
      await logInThroughFake(app, {id: '1', name: 'Ada Lovelace'})
    )

    const response = await app.inject({method: 'GET', url: '/api/me', cookies})

    expect(response.statusCode).toBe(200)
    expect(response.headers['content-type']).toMatch(/^application\/json/)
    expect(accountSchema.parse(response.json())).toMatchObject({
      displayName: 'Ada Lovelace',
      avatarUrl: null
    })
  })

  it.each([
    ['without a session cookie', {}],
    ['with an unknown session', {[SESSION_COOKIE_NAME]: 'not-a-session'}]
  ])('rejects a request %s as a problem', async (_case, cookies) => {
    app = buildTestApp()

    const response = await app.inject({method: 'GET', url: '/api/me', cookies})

    expect(response.statusCode).toBe(401)
    expect(response.headers['content-type']).toMatch(
      /^application\/problem\+json/
    )
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      status: 401,
      title: 'Not logged in'
    })
  })

  it('rejects every other API route without a session too', async () => {
    app = buildTestApp()

    const response = await app.inject({method: 'GET', url: '/api/anything'})

    expect(response.statusCode).toBe(401)
  })
})
