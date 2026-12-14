import {accountSchema} from '@alexandria/common/account-schema'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {buildContribution} from './testing/build-contribution.ts'
import {captureIdeaOverHttp} from './testing/capture-idea-over-http.ts'
import {readIdeaOverHttp} from './testing/read-idea-over-http.ts'
import {rewriteCoreStatementOverHttp} from './testing/rewrite-core-statement-over-http.ts'
import {KETTLE_STATEMENT} from './testing/kettle-statement.ts'
import {REWRITTEN_KETTLE_STATEMENT} from './testing/rewritten-kettle-statement.ts'
import {UNKNOWN_IDEA} from './testing/unknown-idea.ts'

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

function rewriteCoreStatement(
  idea: Pick<Idea, 'id' | 'version'>,
  coreStatement: string
): Promise<LightMyRequestResponse> {
  return rewriteCoreStatementOverHttp(app, cookies, idea, coreStatement)
}

function readIdea(ideaId: string): Promise<Idea> {
  return readIdeaOverHttp(app, cookies, ideaId)
}

describe('PUT /api/ideas/:ideaId/core-statement', () => {
  it('rewrites the Core Statement and records the old and new wording for the Account', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await rewriteCoreStatement(
      kettle,
      REWRITTEN_KETTLE_STATEMENT
    )

    expect(response.statusCode).toBe(200)
    const rewritten = ideaSchema.parse(response.json())
    expect(rewritten).toMatchObject({
      coreStatement: REWRITTEN_KETTLE_STATEMENT,
      version: 2
    })
    expect(rewritten.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'core-statement-rewritten',
        body: REWRITTEN_KETTLE_STATEMENT,
        previousBody: KETTLE_STATEMENT,
        accountId: me.id
      })
    )
  })

  it('records each rewrite, so the wording can be followed back', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const rewritten = ideaSchema.parse(
      (await rewriteCoreStatement(kettle, REWRITTEN_KETTLE_STATEMENT)).json()
    )

    const response = await rewriteCoreStatement(rewritten, KETTLE_STATEMENT)

    expect(
      ideaSchema
        .parse(response.json())
        .contributions.filter(({kind}) => kind === 'core-statement-rewritten')
        .map(({previousBody, body}) => [previousBody, body])
    ).toEqual([
      [KETTLE_STATEMENT, REWRITTEN_KETTLE_STATEMENT],
      [REWRITTEN_KETTLE_STATEMENT, KETTLE_STATEMENT]
    ])
  })

  it('rewrites without the whitespace around the Core Statement', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await rewriteCoreStatement(
      kettle,
      `  ${REWRITTEN_KETTLE_STATEMENT} `
    )

    expect(ideaSchema.parse(response.json()).coreStatement).toBe(
      REWRITTEN_KETTLE_STATEMENT
    )
  })

  it('changes nothing when the Core Statement already says it', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await rewriteCoreStatement(kettle, KETTLE_STATEMENT)

    expect(ideaSchema.parse(response.json())).toEqual(kettle)
  })

  it(`refuses a Core Statement longer than ${String(CORE_STATEMENT_MAX_LENGTH)} characters and changes nothing`, async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await rewriteCoreStatement(
      kettle,
      'a'.repeat(CORE_STATEMENT_MAX_LENGTH + 1)
    )

    expect(response.statusCode).toBe(400)
    expect(await readIdea(kettle.id)).toEqual(kettle)
  })

  it(`accepts a Core Statement of exactly ${String(CORE_STATEMENT_MAX_LENGTH)} characters`, async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await rewriteCoreStatement(
      kettle,
      'a'.repeat(CORE_STATEMENT_MAX_LENGTH)
    )

    expect(response.statusCode).toBe(200)
  })

  it('refuses a blank Core Statement as a bad request', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await rewriteCoreStatement(kettle, '   ')

    expect(response.statusCode).toBe(400)
    expect(await readIdea(kettle.id)).toEqual(kettle)
  })

  it('refuses a rewrite from a version that is no longer current and changes nothing', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const rewritten = ideaSchema.parse(
      (await rewriteCoreStatement(kettle, REWRITTEN_KETTLE_STATEMENT)).json()
    )

    const response = await rewriteCoreStatement(kettle, KETTLE_STATEMENT)

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Version conflict'
    })
    expect(await readIdea(kettle.id)).toEqual(rewritten)
  })

  it('refuses an unknown Idea as not found', async () => {
    const response = await rewriteCoreStatement(
      UNKNOWN_IDEA,
      REWRITTEN_KETTLE_STATEMENT
    )

    expect(response.statusCode).toBe(404)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Idea not found'
    })
  })
})
