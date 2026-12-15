import {accountSchema} from '@alexandria/common/account-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {createProblemOverHttp} from '../problems/testing/create-problem-over-http.ts'
import {buildContribution} from './testing/build-contribution.ts'
import {captureIdeaOverHttp} from './testing/capture-idea-over-http.ts'
import {linkProblemOverHttp} from './testing/link-problem-over-http.ts'
import {unlinkProblemOverHttp} from './testing/unlink-problem-over-http.ts'
import {KETTLE_STATEMENT} from './testing/kettle-statement.ts'
import {KETTLE_PROBLEM} from '../problems/testing/kettle-problem.ts'
import {SECOND_PROBLEM} from '../problems/testing/second-problem.ts'
import {UNKNOWN_IDEA} from './testing/unknown-idea.ts'
import {uniqueTitle} from './testing/unique-title.ts'

let app: FastifyInstance
let cookies: Record<string, string>

beforeEach(async () => {
  app = buildTestApp({ALLOWED_GITHUB_IDS: '1'})
  cookies = readSessionCookie(
    await logInThroughFake(app, {id: '1', name: 'Ada Lovelace'})
  )
})

afterEach(async () => {
  await app.close()
})

describe('GET /api/ideas/:ideaId', () => {
  it('reads one Idea', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await app.inject({
      method: 'GET',
      url: `/api/ideas/${kettle.id}`,
      cookies
    })

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json())).toEqual(kettle)
  })

  it('refuses an unknown Idea as not found', async () => {
    const response = await app.inject({
      method: 'GET',
      url: `/api/ideas/${UNKNOWN_IDEA.id}`,
      cookies
    })

    expect(response.statusCode).toBe(404)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Idea not found'
    })
  })
})

describe('PUT /api/ideas/:ideaId/problems/:problemId', () => {
  it('links the Problem, records a Contribution for the Account and moves to the next version', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)

    const response = await linkProblemOverHttp(app, cookies, kettle, cold.id)

    expect(response.statusCode).toBe(200)
    const linked = ideaSchema.parse(response.json())
    expect(linked).toMatchObject({
      version: 2,
      problems: [{id: cold.id, title: cold.title, statement: KETTLE_PROBLEM}]
    })
    expect(linked.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'problem-linked',
        body: KETTLE_PROBLEM,
        accountId: me.id
      })
    )
  })

  it('links many Problems, listed alphabetically', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const noisy = await createProblemOverHttp(app, cookies, SECOND_PROBLEM)
    const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    const once = ideaSchema.parse(
      (await linkProblemOverHttp(app, cookies, kettle, cold.id)).json()
    )

    const twice = ideaSchema.parse(
      (await linkProblemOverHttp(app, cookies, once, noisy.id)).json()
    )

    expect(twice.problems.map(({statement}) => statement)).toEqual([
      SECOND_PROBLEM,
      KETTLE_PROBLEM
    ])
  })

  it('changes nothing when the Problem is already linked', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    const linked = ideaSchema.parse(
      (await linkProblemOverHttp(app, cookies, kettle, cold.id)).json()
    )

    const response = await linkProblemOverHttp(app, cookies, linked, cold.id)

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json())).toEqual(linked)
  })

  it('refuses a link from a version that is no longer current and changes nothing', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    const noisy = await createProblemOverHttp(app, cookies, SECOND_PROBLEM)
    const linked = ideaSchema.parse(
      (await linkProblemOverHttp(app, cookies, kettle, cold.id)).json()
    )

    const response = await linkProblemOverHttp(app, cookies, kettle, noisy.id)

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Version conflict'
    })
    const current = await app.inject({
      method: 'GET',
      url: `/api/ideas/${kettle.id}`,
      cookies
    })
    expect(ideaSchema.parse(current.json())).toEqual(linked)
  })

  it('refuses an unknown Problem as not found', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await linkProblemOverHttp(
      app,
      cookies,
      kettle,
      'no-such-problem'
    )

    expect(response.statusCode).toBe(404)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Problem not found'
    })
  })

  it('refuses an unknown Idea as not found', async () => {
    const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)

    const response = await linkProblemOverHttp(
      app,
      cookies,
      UNKNOWN_IDEA,
      cold.id
    )

    expect(response.statusCode).toBe(404)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Idea not found'
    })
  })

  it('refuses a link without a version', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)

    const response = await app.inject({
      method: 'PUT',
      url: `/api/ideas/${kettle.id}/problems/${cold.id}`,
      cookies,
      payload: {}
    })

    expect(response.statusCode).toBe(400)
  })
})

describe('DELETE /api/ideas/:ideaId/problems/:problemId', () => {
  it('unlinks the Problem, records a Contribution and moves to the next version', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    await linkProblemOverHttp(app, cookies, kettle, cold.id)

    const response = await unlinkProblemOverHttp(
      app,
      cookies,
      {id: kettle.id, version: 2},
      cold.id
    )

    expect(response.statusCode).toBe(200)
    const unlinked = ideaSchema.parse(response.json())
    expect(unlinked).toMatchObject({version: 3, problems: []})
    expect(
      unlinked.contributions.map(({kind, body}) => ({kind, body}))
    ).toEqual([
      {kind: 'captured', body: KETTLE_STATEMENT},
      {kind: 'problem-linked', body: KETTLE_PROBLEM},
      {kind: 'problem-unlinked', body: KETTLE_PROBLEM}
    ])
  })

  it('changes nothing when the Problem is not linked', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)

    const response = await unlinkProblemOverHttp(
      app,
      cookies,
      {id: kettle.id, version: 1},
      cold.id
    )

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json())).toEqual(kettle)
  })

  it('refuses an unlink from a version that is no longer current', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    await linkProblemOverHttp(app, cookies, kettle, cold.id)

    const response = await unlinkProblemOverHttp(
      app,
      cookies,
      {id: kettle.id, version: 1},
      cold.id
    )

    expect(response.statusCode).toBe(409)
  })
})

describe('POST /api/ideas with Problem IDs', () => {
  it('links each Problem at capture, recording a Contribution for each', async () => {
    const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)

    const response = await app.inject({
      method: 'POST',
      url: '/api/ideas',
      cookies,
      payload: {
        title: uniqueTitle(),
        coreStatement: KETTLE_STATEMENT,
        ideaType: 'software',
        problemIds: [cold.id]
      }
    })

    expect(response.statusCode).toBe(201)
    const idea = ideaSchema.parse(response.json())
    expect(idea).toMatchObject({
      version: 1,
      problems: [{id: cold.id, title: cold.title, statement: KETTLE_PROBLEM}]
    })
    expect(idea.contributions.map(({kind, body}) => ({kind, body}))).toEqual([
      {kind: 'captured', body: KETTLE_STATEMENT},
      {kind: 'problem-linked', body: KETTLE_PROBLEM}
    ])
  })

  it('refuses a capture naming a Problem that does not exist as a bad request and stores nothing', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/ideas',
      cookies,
      payload: {
        title: uniqueTitle(),
        coreStatement: KETTLE_STATEMENT,
        ideaType: 'software',
        problemIds: ['no-such-problem']
      }
    })

    expect(response.statusCode).toBe(400)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Unknown Problem',
      detail: 'No Problem has the id no-such-problem'
    })
    const listed = await app.inject({method: 'GET', url: '/api/ideas', cookies})
    expect(listed.json()).toEqual([])
  })
})
