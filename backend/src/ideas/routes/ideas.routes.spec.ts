import {accountSchema} from '@alexandria/common/account-schema'
import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import {ideaSchema} from '@alexandria/common/idea-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import {afterEach, describe, expect, it} from 'vitest'
import type {FastifyInstance} from 'fastify'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {logInThroughFake} from '../../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../../auth/testing/read-session-cookie.ts'
import {KETTLE_ASSUMPTION} from '../testing/kettle-assumption.ts'
import {KETTLE_TITLE} from '../testing/kettle-title.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {KETTLE_QUESTION} from '../testing/kettle-question.ts'
import {uniqueTitle} from '../testing/unique-title.ts'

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
        title: uniqueTitle(),
        coreStatement: KETTLE_STATEMENT,
        ideaType: 'software'
      }
    })

    expect(response.statusCode).toBe(201)
    expect(ideaSchema.parse(response.json())).toMatchObject({
      coreStatement: KETTLE_STATEMENT,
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
      payload: {
        title: uniqueTitle(),
        coreStatement: 'A stray thought about rain',
        ideaType: 'other'
      }
    })

    expect(response.statusCode).toBe(201)
    expect(ideaSchema.parse(response.json())).toMatchObject({
      ideaType: 'other',
      stage: null
    })
  })

  it.each([
    [
      'without an Idea Type',
      {title: KETTLE_TITLE, coreStatement: 'Missing its type'}
    ],
    [
      'with an Idea Type outside the list',
      {
        title: KETTLE_TITLE,
        coreStatement: 'Wrong type',
        ideaType: 'gardening'
      }
    ],
    [
      'with a Core Statement over 500 characters',
      {
        title: KETTLE_TITLE,
        coreStatement: 'x'.repeat(501),
        ideaType: 'business'
      }
    ],
    [
      `with an Assumption over ${String(ASSUMPTION_TEXT_MAX_LENGTH)} characters`,
      {
        title: KETTLE_TITLE,
        coreStatement: KETTLE_STATEMENT,
        ideaType: 'software',
        assumptions: ['x'.repeat(ASSUMPTION_TEXT_MAX_LENGTH + 1)]
      }
    ],
    [
      'with a blank Core Statement',
      {title: KETTLE_TITLE, coreStatement: '   ', ideaType: 'business'}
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
      payload: {
        title: uniqueTitle(),
        coreStatement: 'Anonymous',
        ideaType: 'software'
      }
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
        title: uniqueTitle(),
        coreStatement: KETTLE_STATEMENT,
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
        coreStatement: KETTLE_STATEMENT,
        contributions: [
          {
            kind: 'captured',
            body: KETTLE_STATEMENT,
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
        title: uniqueTitle(),
        coreStatement: KETTLE_STATEMENT,
        ideaType: 'software',
        questions: [KETTLE_QUESTION],
        assumptions: [KETTLE_ASSUMPTION]
      }
    })

    expect(response.statusCode).toBe(201)
    const idea = ideaSchema.parse(response.json())
    expect(idea.questions).toMatchObject([
      {text: KETTLE_QUESTION, blocking: false, answer: null}
    ])
    expect(idea.contributions).toMatchObject([
      {kind: 'captured'},
      {
        kind: 'question-added',
        body: KETTLE_QUESTION,
        questionId: idea.questions[0]?.id
      },
      {
        kind: 'assumption-added',
        body: KETTLE_ASSUMPTION,
        assumptionId: idea.assumptions[0]?.id
      }
    ])
  })
})
