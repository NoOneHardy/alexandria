import {accountSchema} from '@alexandria/common/account-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import {afterEach, describe, expect, it} from 'vitest'
import type {FastifyInstance} from 'fastify'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {logInThroughFake} from '../../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../../auth/testing/read-session-cookie.ts'

describe('POST /api/ideas', () => {
  let app: FastifyInstance
  let cookies: Record<string, string>

  afterEach(async () => {
    await app.close()
  })

  async function startLoggedInApp(): Promise<void> {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1'})
    cookies = readSessionCookie(
      await logInThroughFake(app, {id: '1', name: 'Ada Lovelace'})
    )
  }

  it('captures a Lifecycle Idea as a Spark', async () => {
    await startLoggedInApp()

    const response = await app.inject({
      method: 'POST',
      url: '/api/ideas',
      cookies,
      payload: {
        coreStatement: 'A kettle that remembers how each person takes tea',
        ideaType: 'software'
      }
    })

    expect(response.statusCode).toBe(201)
    expect(ideaSchema.parse(response.json())).toMatchObject({
      coreStatement: 'A kettle that remembers how each person takes tea',
      ideaType: 'software',
      stage: 'spark',
      version: 1
    })
  })

  it('captures an Other Idea outside the Lifecycle, with no stage', async () => {
    await startLoggedInApp()

    const response = await app.inject({
      method: 'POST',
      url: '/api/ideas',
      cookies,
      payload: {coreStatement: 'A stray thought about rain', ideaType: 'other'}
    })

    expect(response.statusCode).toBe(201)
    expect(ideaSchema.parse(response.json())).toMatchObject({
      ideaType: 'other',
      stage: null
    })
  })

  it.each([
    ['without an Idea Type', {coreStatement: 'Missing its type'}],
    [
      'with an Idea Type outside the list',
      {coreStatement: 'Wrong type', ideaType: 'gardening'}
    ],
    [
      'with a Core Statement over 500 characters',
      {coreStatement: 'x'.repeat(501), ideaType: 'business'}
    ],
    [
      'with a blank Core Statement',
      {coreStatement: '   ', ideaType: 'business'}
    ]
  ])('refuses a capture %s as a problem', async (_case, payload) => {
    await startLoggedInApp()

    const response = await app.inject({
      method: 'POST',
      url: '/api/ideas',
      cookies,
      payload
    })

    expect(response.statusCode).toBe(400)
    expect(response.headers['content-type']).toMatch(
      /^application\/problem\+json/
    )
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      status: 400
    })
  })

  it('refuses a capture without a session', async () => {
    app = buildTestApp()

    const response = await app.inject({
      method: 'POST',
      url: '/api/ideas',
      payload: {coreStatement: 'Anonymous', ideaType: 'software'}
    })

    expect(response.statusCode).toBe(401)
  })
})

describe('GET /api/ideas', () => {
  let app: FastifyInstance

  afterEach(async () => {
    await app.close()
  })

  it('lists a captured Idea with the Contribution that recorded it for the Account', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1'})
    const cookies = readSessionCookie(
      await logInThroughFake(app, {id: '1', name: 'Ada Lovelace'})
    )
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    await app.inject({
      method: 'POST',
      url: '/api/ideas',
      cookies,
      payload: {
        coreStatement: 'A kettle that remembers how each person takes tea',
        ideaType: 'software'
      }
    })

    const response = await app.inject({
      method: 'GET',
      url: '/api/ideas',
      cookies
    })

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.array().parse(response.json())).toMatchObject([
      {
        coreStatement: 'A kettle that remembers how each person takes tea',
        contributions: [
          {
            kind: 'captured',
            body: 'A kettle that remembers how each person takes tea',
            accountId: me.id,
            agentClientId: null
          }
        ]
      }
    ])
  })
})

describe('POST /api/ideas with Questions and Assumptions', () => {
  let app: FastifyInstance

  afterEach(async () => {
    await app.close()
  })

  it('adds each Question open and not Blocking, and records it and each Assumption as a Contribution of the capture', async () => {
    app = buildTestApp({ALLOWED_GITHUB_IDS: '1'})
    const cookies = readSessionCookie(
      await logInThroughFake(app, {id: '1', name: 'Ada Lovelace'})
    )

    const response = await app.inject({
      method: 'POST',
      url: '/api/ideas',
      cookies,
      payload: {
        coreStatement: 'A kettle that remembers how each person takes tea',
        ideaType: 'software',
        questions: ['Who shares a kettle?'],
        assumptions: ['People tell the kettle how they take tea']
      }
    })

    expect(response.statusCode).toBe(201)
    const idea = ideaSchema.parse(response.json())
    expect(idea.questions).toMatchObject([
      {text: 'Who shares a kettle?', blocking: false, answer: null}
    ])
    expect(idea.contributions).toMatchObject([
      {kind: 'captured'},
      {
        kind: 'question-added',
        body: 'Who shares a kettle?',
        questionId: idea.questions[0]?.id
      },
      {kind: 'assumption', body: 'People tell the kettle how they take tea'}
    ])
  })
})
