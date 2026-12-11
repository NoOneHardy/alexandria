import {accountSchema} from '@alexandria/common/account-schema'
import {FIRST_STEP_MAX_LENGTH} from '@alexandria/common/first-step-max-length'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {buildContribution} from './testing/build-contribution.ts'
import {captureIdeaOverHttp} from './testing/capture-idea-over-http.ts'
import {clearFirstStepOverHttp} from './testing/clear-first-step-over-http.ts'
import {readIdeaOverHttp} from './testing/read-idea-over-http.ts'
import {setFirstStepOverHttp} from './testing/set-first-step-over-http.ts'
import {KETTLE_FIRST_STEP} from './testing/kettle-first-step.ts'
import {KETTLE_STATEMENT} from './testing/kettle-statement.ts'
import {REWRITTEN_KETTLE_FIRST_STEP} from './testing/rewritten-kettle-first-step.ts'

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

function setFirstStep(
  idea: Pick<Idea, 'id' | 'version'>,
  firstStep: string
): Promise<LightMyRequestResponse> {
  return setFirstStepOverHttp(app, cookies, idea, firstStep)
}

function readIdea(ideaId: string): Promise<Idea> {
  return readIdeaOverHttp(app, cookies, ideaId)
}

describe('PUT /api/ideas/:ideaId/first-step', () => {
  it('sets the First Step and records it for the Account', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await setFirstStep(kettle, KETTLE_FIRST_STEP)

    expect(response.statusCode).toBe(200)
    const stepped = ideaSchema.parse(response.json())
    expect(stepped).toMatchObject({firstStep: KETTLE_FIRST_STEP, version: 2})
    expect(stepped.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'first-step-set',
        body: KETTLE_FIRST_STEP,
        accountId: me.id
      })
    )
  })

  it('rewrites the First Step and records each version', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const stepped = ideaSchema.parse(
      (await setFirstStep(kettle, KETTLE_FIRST_STEP)).json()
    )

    const response = await setFirstStep(stepped, REWRITTEN_KETTLE_FIRST_STEP)

    const rewritten = ideaSchema.parse(response.json())
    expect(rewritten.firstStep).toBe(REWRITTEN_KETTLE_FIRST_STEP)
    expect(
      rewritten.contributions
        .filter(({kind}) => kind === 'first-step-set')
        .map(({body}) => body)
    ).toEqual([KETTLE_FIRST_STEP, REWRITTEN_KETTLE_FIRST_STEP])
  })

  it('changes nothing when the First Step already says it', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const stepped = ideaSchema.parse(
      (await setFirstStep(kettle, KETTLE_FIRST_STEP)).json()
    )

    const response = await setFirstStep(stepped, KETTLE_FIRST_STEP)

    expect(ideaSchema.parse(response.json())).toEqual(stepped)
  })

  it(`refuses a First Step longer than ${String(FIRST_STEP_MAX_LENGTH)} characters and changes nothing`, async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await setFirstStep(
      kettle,
      'a'.repeat(FIRST_STEP_MAX_LENGTH + 1)
    )

    expect(response.statusCode).toBe(400)
    expect(await readIdea(kettle.id)).toEqual(kettle)
  })

  it(`accepts a First Step of exactly ${String(FIRST_STEP_MAX_LENGTH)} characters`, async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await setFirstStep(
      kettle,
      'a'.repeat(FIRST_STEP_MAX_LENGTH)
    )

    expect(response.statusCode).toBe(200)
  })

  it('refuses a blank First Step as a bad request', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await setFirstStep(kettle, '   ')

    expect(response.statusCode).toBe(400)
    expect(await readIdea(kettle.id)).toEqual(kettle)
  })

  it('refuses a First Step from a version that is no longer current and changes nothing', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const stepped = ideaSchema.parse(
      (await setFirstStep(kettle, KETTLE_FIRST_STEP)).json()
    )

    const response = await setFirstStep(kettle, REWRITTEN_KETTLE_FIRST_STEP)

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Version conflict'
    })
    expect(await readIdea(kettle.id)).toEqual(stepped)
  })

  it('refuses an unknown Idea as not found', async () => {
    const response = await setFirstStep(
      {id: 'no-such-idea', version: 1},
      KETTLE_FIRST_STEP
    )

    expect(response.statusCode).toBe(404)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Idea not found'
    })
  })
})

describe('DELETE /api/ideas/:ideaId/first-step', () => {
  it('clears the First Step and records the cleared text for the Account', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const stepped = ideaSchema.parse(
      (await setFirstStep(kettle, KETTLE_FIRST_STEP)).json()
    )

    const response = await clearFirstStepOverHttp(app, cookies, stepped)

    expect(response.statusCode).toBe(200)
    const cleared = ideaSchema.parse(response.json())
    expect(cleared).toMatchObject({firstStep: null, version: 3})
    expect(cleared.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'first-step-cleared',
        body: KETTLE_FIRST_STEP,
        accountId: me.id
      })
    )
  })

  it('changes nothing when the Idea has no First Step', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await clearFirstStepOverHttp(app, cookies, kettle)

    expect(ideaSchema.parse(response.json())).toEqual(kettle)
  })

  it('refuses a clear from a version that is no longer current and changes nothing', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const stepped = ideaSchema.parse(
      (await setFirstStep(kettle, KETTLE_FIRST_STEP)).json()
    )

    const response = await clearFirstStepOverHttp(app, cookies, kettle)

    expect(response.statusCode).toBe(409)
    expect(await readIdea(kettle.id)).toEqual(stepped)
  })

  it('refuses an unknown Idea as not found', async () => {
    const response = await clearFirstStepOverHttp(app, cookies, {
      id: 'no-such-idea',
      version: 1
    })

    expect(response.statusCode).toBe(404)
  })
})
