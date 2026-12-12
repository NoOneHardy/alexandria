import {type Problem, problemSchema} from '@alexandria/common/problem-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import {problemWithLinkedIdeasSchema} from '@alexandria/common/problem-with-linked-ideas-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {logInThroughFake} from '../../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../../auth/testing/read-session-cookie.ts'
import {captureIdeaOverHttp} from '../../ideas/testing/capture-idea-over-http.ts'
import {linkProblemOverHttp} from '../../ideas/testing/link-problem-over-http.ts'
import {createProblemOverHttp} from '../testing/create-problem-over-http.ts'
import {KETTLE_STATEMENT} from '../../ideas/testing/kettle-statement.ts'
import {KETTLE_PROBLEM} from '../testing/kettle-problem.ts'
import {SECOND_PROBLEM} from '../testing/second-problem.ts'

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

function createProblem(statement: string): Promise<Problem> {
  return createProblemOverHttp(app, cookies, statement)
}

describe('POST /api/problems', () => {
  it('creates a Problem at version 1', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/problems',
      cookies,
      payload: {statement: `  ${KETTLE_PROBLEM}  `}
    })

    expect(response.statusCode).toBe(201)
    expect(problemSchema.parse(response.json())).toMatchObject({
      statement: KETTLE_PROBLEM,
      version: 1
    })
  })

  it.each([
    ['without a statement', {}],
    ['with a blank statement', {statement: '   '}],
    ['with a statement over 300 characters', {statement: 'x'.repeat(301)}]
  ])('refuses a Problem %s as a problem', async (_case, payload) => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/problems',
      cookies,
      payload
    })

    expect(response.statusCode).toBe(400)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      status: 400
    })
  })

  it('refuses a Problem without a session', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/problems',
      payload: {statement: KETTLE_PROBLEM}
    })

    expect(response.statusCode).toBe(401)
  })
})

describe('GET /api/problems', () => {
  it('lists every Problem in alphabetical order', async () => {
    const noisy = await createProblem(SECOND_PROBLEM)
    const cold = await createProblem(KETTLE_PROBLEM)

    const response = await app.inject({
      method: 'GET',
      url: '/api/problems',
      cookies
    })

    expect(response.statusCode).toBe(200)
    expect(problemSchema.array().parse(response.json())).toEqual([noisy, cold])
  })

  it('lists only the Problems whose statement contains the search, ignoring case', async () => {
    const cold = await createProblem(KETTLE_PROBLEM)
    await createProblem(SECOND_PROBLEM)

    const response = await app.inject({
      method: 'GET',
      url: '/api/problems?search=COLD',
      cookies
    })

    expect(problemSchema.array().parse(response.json())).toEqual([cold])
  })

  it('treats % in the search as a plain character', async () => {
    await createProblem(KETTLE_PROBLEM)
    const percent = await createProblem('Only 5% of tea is drunk hot')

    const response = await app.inject({
      method: 'GET',
      url: '/api/problems?search=%25',
      cookies
    })

    expect(problemSchema.array().parse(response.json())).toEqual([percent])
  })
})

describe('GET /api/problems/:problemId', () => {
  it('reads a Problem with no linked Ideas', async () => {
    const cold = await createProblem(KETTLE_PROBLEM)

    const response = await app.inject({
      method: 'GET',
      url: `/api/problems/${cold.id}`,
      cookies
    })

    expect(response.statusCode).toBe(200)
    expect(problemWithLinkedIdeasSchema.parse(response.json())).toEqual({
      ...cold,
      linkedIdeas: []
    })
  })

  it('refuses an unknown Problem as not found', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/problems/no-such-problem',
      cookies
    })

    expect(response.statusCode).toBe(404)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      status: 404,
      title: 'Problem not found'
    })
  })
})

describe('PUT /api/problems/:problemId', () => {
  it('rewrites the statement and moves to the next version', async () => {
    const cold = await createProblem(KETTLE_PROBLEM)

    const response = await app.inject({
      method: 'PUT',
      url: `/api/problems/${cold.id}`,
      cookies,
      payload: {statement: SECOND_PROBLEM, version: 1}
    })

    expect(response.statusCode).toBe(200)
    expect(problemSchema.parse(response.json())).toEqual({
      id: cold.id,
      statement: SECOND_PROBLEM,
      version: 2
    })
  })

  it('refuses a rewrite of a version that is no longer current and changes nothing', async () => {
    const cold = await createProblem(KETTLE_PROBLEM)
    await app.inject({
      method: 'PUT',
      url: `/api/problems/${cold.id}`,
      cookies,
      payload: {statement: 'Tea cools too fast', version: 1}
    })

    const response = await app.inject({
      method: 'PUT',
      url: `/api/problems/${cold.id}`,
      cookies,
      payload: {statement: SECOND_PROBLEM, version: 1}
    })

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Version conflict'
    })
    const current = await app.inject({
      method: 'GET',
      url: `/api/problems/${cold.id}`,
      cookies
    })
    expect(problemSchema.parse(current.json())).toMatchObject({
      statement: 'Tea cools too fast',
      version: 2
    })
  })

  it('refuses a statement over 300 characters', async () => {
    const cold = await createProblem(KETTLE_PROBLEM)

    const response = await app.inject({
      method: 'PUT',
      url: `/api/problems/${cold.id}`,
      cookies,
      payload: {statement: 'x'.repeat(301), version: 1}
    })

    expect(response.statusCode).toBe(400)
  })

  it('refuses a rewrite of an unknown Problem as not found', async () => {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/problems/no-such-problem',
      cookies,
      payload: {statement: KETTLE_PROBLEM, version: 1}
    })

    expect(response.statusCode).toBe(404)
  })
})

describe('DELETE /api/problems/:problemId', () => {
  it('deletes a Problem no Idea is linked to', async () => {
    const cold = await createProblem(KETTLE_PROBLEM)

    const response = await app.inject({
      method: 'DELETE',
      url: `/api/problems/${cold.id}`,
      cookies
    })

    expect(response.statusCode).toBe(204)
    const listed = await app.inject({
      method: 'GET',
      url: '/api/problems',
      cookies
    })
    expect(listed.json()).toEqual([])
  })

  it('refuses to delete an unknown Problem as not found', async () => {
    const response = await app.inject({
      method: 'DELETE',
      url: '/api/problems/no-such-problem',
      cookies
    })

    expect(response.statusCode).toBe(404)
  })
})

describe('a Problem with linked Ideas', () => {
  it('shows every Idea linked to it', async () => {
    const cold = await createProblem(KETTLE_PROBLEM)
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    await linkProblemOverHttp(app, cookies, kettle, cold.id)
    await captureIdeaOverHttp(app, cookies, 'An unrelated Idea')

    const response = await app.inject({
      method: 'GET',
      url: `/api/problems/${cold.id}`,
      cookies
    })

    expect(problemWithLinkedIdeasSchema.parse(response.json())).toEqual({
      ...cold,
      linkedIdeas: [
        {
          id: kettle.id,
          title: kettle.title,
          coreStatement: KETTLE_STATEMENT,
          ideaType: 'software',
          stage: 'spark'
        }
      ]
    })
  })

  it('refuses to be deleted and stays in the collection', async () => {
    const cold = await createProblem(KETTLE_PROBLEM)
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    await linkProblemOverHttp(app, cookies, kettle, cold.id)

    const response = await app.inject({
      method: 'DELETE',
      url: `/api/problems/${cold.id}`,
      cookies
    })

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      status: 409,
      title: 'Problem still linked'
    })
    const listed = await app.inject({
      method: 'GET',
      url: '/api/problems',
      cookies
    })
    expect(problemSchema.array().parse(listed.json())).toEqual([cold])
  })

  it('can be deleted once its last Idea is unlinked', async () => {
    const cold = await createProblem(KETTLE_PROBLEM)
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    await linkProblemOverHttp(app, cookies, kettle, cold.id)
    await app.inject({
      method: 'DELETE',
      url: `/api/ideas/${kettle.id}/problems/${cold.id}?version=2`,
      cookies
    })

    const response = await app.inject({
      method: 'DELETE',
      url: `/api/problems/${cold.id}`,
      cookies
    })

    expect(response.statusCode).toBe(204)
  })
})
