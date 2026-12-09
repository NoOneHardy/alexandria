import {accountSchema} from '@alexandria/common/account-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import {stageMoveRefusedSchema} from '@alexandria/common/stage-move-refused-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {createProblemOverHttp} from '../problems/testing/create-problem-over-http.ts'
import {captureIdeaOverHttp} from './testing/capture-idea-over-http.ts'
import {linkProblemOverHttp} from './testing/link-problem-over-http.ts'

const KETTLE_STATEMENT = 'A kettle that remembers how each person takes tea'
const COLD_TEA = 'Tea goes cold before anyone drinks it'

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

function moveStage(
  idea: Pick<Idea, 'id' | 'version'>,
  stage: string
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'PUT',
    url: `/api/ideas/${idea.id}/stage`,
    cookies,
    payload: {stage, version: idea.version}
  })
}

async function readIdea(ideaId: string): Promise<Idea> {
  return ideaSchema.parse(
    (
      await app.inject({method: 'GET', url: `/api/ideas/${ideaId}`, cookies})
    ).json()
  )
}

async function unlinkEveryProblem(idea: Idea): Promise<Idea> {
  let current = idea
  for (const {id} of idea.problems) {
    current = ideaSchema.parse(
      (
        await app.inject({
          method: 'DELETE',
          url: `/api/ideas/${current.id}/problems/${id}?version=${String(current.version)}`,
          cookies
        })
      ).json()
    )
  }
  return current
}

async function captureExploredIdea(): Promise<Idea> {
  const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
  const cold = await createProblemOverHttp(app, cookies, COLD_TEA)
  const linked = ideaSchema.parse(
    (await linkProblemOverHttp(app, cookies, kettle, cold.id)).json()
  )
  return ideaSchema.parse((await moveStage(linked, 'explored')).json())
}

describe('PUT /api/ideas/:ideaId/stage', () => {
  it('moves a Spark with a linked Problem to Explored and records the move for the Account', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const cold = await createProblemOverHttp(app, cookies, COLD_TEA)
    const linked = ideaSchema.parse(
      (await linkProblemOverHttp(app, cookies, kettle, cold.id)).json()
    )

    const response = await moveStage(linked, 'explored')

    expect(response.statusCode).toBe(200)
    const explored = ideaSchema.parse(response.json())
    expect(explored).toMatchObject({stage: 'explored', version: 3})
    expect(explored.contributions.at(-1)).toEqual({
      kind: 'stage-changed',
      body: 'explored',
      questionId: null,
      accountId: me.id,
      agentClientId: null
    })
  })

  it('refuses a move to Explored without a Problem, lists what is missing and changes nothing', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await moveStage(kettle, 'explored')

    expect(response.statusCode).toBe(409)
    expect(stageMoveRefusedSchema.parse(response.json())).toMatchObject({
      title: 'Stage requirements missing',
      missingRequirements: ['problem']
    })
    expect(await readIdea(kettle.id)).toEqual(kettle)
  })

  it('moves an Explored Idea back to Spark even after it lost its Problem', async () => {
    const explored = await captureExploredIdea()
    const unlinked = await unlinkEveryProblem(explored)

    const response = await moveStage(unlinked, 'spark')

    expect(response.statusCode).toBe(200)
    const spark = ideaSchema.parse(response.json())
    expect(spark.stage).toBe('spark')
    expect(spark.contributions.at(-1)).toMatchObject({
      kind: 'stage-changed',
      body: 'spark'
    })
  })

  it('changes nothing when the Idea is already at the stage', async () => {
    const explored = await captureExploredIdea()

    const response = await moveStage(explored, 'explored')

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json())).toEqual(explored)
  })

  it('refuses any stage move for an Other Idea', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/ideas',
      cookies,
      payload: {coreStatement: 'A stray thought about rain', ideaType: 'other'}
    })
    const rain = ideaSchema.parse(response.json())

    const moved = await moveStage(rain, 'spark')

    expect(moved.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(moved.json())).toMatchObject({
      title: 'Idea outside the Lifecycle'
    })
    expect(await readIdea(rain.id)).toEqual(rain)
  })

  it('refuses a move from a version that is no longer current', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const cold = await createProblemOverHttp(app, cookies, COLD_TEA)
    await linkProblemOverHttp(app, cookies, kettle, cold.id)

    const response = await moveStage(kettle, 'explored')

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Version conflict'
    })
  })

  it('refuses an unknown Idea as not found', async () => {
    const response = await moveStage(
      {id: 'no-such-idea', version: 1},
      'explored'
    )

    expect(response.statusCode).toBe(404)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Idea not found'
    })
  })

  it('refuses a stage outside the Lifecycle as a bad request', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await moveStage(kettle, 'finished')

    expect(response.statusCode).toBe(400)
  })
})

describe('missing requirements', () => {
  it('lists a linked Problem as missing for a Spark without one', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    expect(kettle.missingRequirements).toEqual(['problem'])
  })

  it('lists nothing missing once a Problem is linked', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const cold = await createProblemOverHttp(app, cookies, COLD_TEA)

    const response = await linkProblemOverHttp(app, cookies, kettle, cold.id)

    expect(ideaSchema.parse(response.json()).missingRequirements).toEqual([])
  })

  it('keeps an Explored Idea that loses its Problem at Explored and lists the Problem as missing', async () => {
    const explored = await captureExploredIdea()

    const unlinked = await unlinkEveryProblem(explored)

    expect(unlinked).toMatchObject({
      stage: 'explored',
      missingRequirements: ['problem']
    })
  })

  it('lists nothing missing for an Other Idea', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/ideas',
      cookies,
      payload: {coreStatement: 'A stray thought about rain', ideaType: 'other'}
    })

    expect(ideaSchema.parse(response.json()).missingRequirements).toEqual([])
  })
})
