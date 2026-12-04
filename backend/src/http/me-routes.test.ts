import {problemDetailsSchema} from '@alexandria/common/problem'
import {afterEach, describe, expect, it} from 'vitest'
import type {FastifyInstance} from 'fastify'
import {buildTestApp} from '../test-app.ts'

describe('GET /api/me', () => {
  let app: FastifyInstance

  afterEach(async () => {
    await app.close()
  })

  it.each([
    ['without a session cookie', {}],
    ['with an unknown session', {alexandria_session: 'not-a-session'}],
  ])('rejects a request %s as a problem', async (_case, cookies) => {
    app = buildTestApp()

    const response = await app.inject({method: 'GET', url: '/api/me', cookies})

    expect(response.statusCode).toBe(401)
    expect(response.headers['content-type']).toMatch(
      /^application\/problem\+json/,
    )
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      status: 401,
      title: 'Not logged in',
    })
  })

  it('rejects every other API route without a session too', async () => {
    app = buildTestApp()

    const response = await app.inject({method: 'GET', url: '/api/anything'})

    expect(response.statusCode).toBe(401)
  })
})
