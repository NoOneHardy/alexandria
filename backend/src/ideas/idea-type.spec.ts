import {accountSchema} from '@alexandria/common/account-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {createProblemOverHttp} from '../problems/testing/create-problem-over-http.ts'
import {KETTLE_PROBLEM} from '../problems/testing/kettle-problem.ts'
import {addAssumptionOverHttp} from './testing/add-assumption-over-http.ts'
import {addQuestionOverHttp} from './testing/add-question-over-http.ts'
import {buildContribution} from './testing/build-contribution.ts'
import {captureIdeaOverHttp} from './testing/capture-idea-over-http.ts'
import {linkProblemOverHttp} from './testing/link-problem-over-http.ts'
import {moveStageOverHttp} from './testing/move-stage-over-http.ts'
import {readIdeaOverHttp} from './testing/read-idea-over-http.ts'
import {reviveIdeaOverHttp} from './testing/revive-idea-over-http.ts'
import {setFirstStepOverHttp} from './testing/set-first-step-over-http.ts'
import {setScaleOverHttp} from './testing/set-scale-over-http.ts'
import {shelveIdeaOverHttp} from './testing/shelve-idea-over-http.ts'
import {KETTLE_ASSUMPTION} from './testing/kettle-assumption.ts'
import {KETTLE_FIRST_STEP} from './testing/kettle-first-step.ts'
import {KETTLE_QUESTION} from './testing/kettle-question.ts'
import {setIdeaTypeOverHttp} from './testing/set-idea-type-over-http.ts'
import {KETTLE_STATEMENT} from './testing/kettle-statement.ts'
import {uniqueTitle} from './testing/unique-title.ts'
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

function captureIdea(ideaType: IdeaType): Promise<Idea> {
  return captureIdeaOverHttp(
    app,
    cookies,
    KETTLE_STATEMENT,
    uniqueTitle(),
    ideaType
  )
}

async function parseIdeaFrom(
  response: Promise<LightMyRequestResponse>
): Promise<Idea> {
  return ideaSchema.parse((await response).json())
}

async function captureShelvedIdeaWithEveryKeptField(): Promise<Idea> {
  const problem = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
  let idea = await captureIdea('software')
  idea = await parseIdeaFrom(
    linkProblemOverHttp(app, cookies, idea, problem.id)
  )
  idea = await parseIdeaFrom(moveStageOverHttp(app, cookies, idea, 'explored'))
  idea = await parseIdeaFrom(
    addQuestionOverHttp(app, cookies, idea, {
      text: KETTLE_QUESTION,
      blocking: true
    })
  )
  idea = await parseIdeaFrom(
    addAssumptionOverHttp(app, cookies, idea, KETTLE_ASSUMPTION)
  )
  idea = await parseIdeaFrom(setScaleOverHttp(app, cookies, idea, 'small'))
  idea = await parseIdeaFrom(
    setFirstStepOverHttp(app, cookies, idea, KETTLE_FIRST_STEP)
  )
  return parseIdeaFrom(shelveIdeaOverHttp(app, cookies, idea))
}

function setIdeaType(
  idea: Pick<Idea, 'id' | 'version'>,
  ideaType: string
): Promise<LightMyRequestResponse> {
  return setIdeaTypeOverHttp(app, cookies, idea, ideaType)
}

describe('PUT /api/ideas/:ideaId/type', () => {
  it('brings an Other Idea into the Lifecycle as a Spark and records it for the Account', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const kettle = await captureIdea('other')

    const response = await setIdeaType(kettle, 'software')

    expect(response.statusCode).toBe(200)
    const software = ideaSchema.parse(response.json())
    expect(software).toMatchObject({
      ideaType: 'software',
      stage: 'spark',
      version: 2
    })
    expect(software.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'type-changed',
        body: 'software',
        previousBody: 'other',
        accountId: me.id
      })
    )
  })

  it('takes a Lifecycle Idea out of the Lifecycle without its stage or Shelved memory and keeps everything else', async () => {
    const shelvedKettle = await captureShelvedIdeaWithEveryKeptField()

    const response = await setIdeaType(shelvedKettle, 'other')

    expect(response.statusCode).toBe(200)
    const other = ideaSchema.parse(response.json())
    expect(other).toMatchObject({
      ideaType: 'other',
      stage: null,
      shelvedFrom: null,
      missingRequirements: [],
      scale: shelvedKettle.scale,
      firstStep: shelvedKettle.firstStep,
      problems: shelvedKettle.problems,
      questions: shelvedKettle.questions,
      assumptions: shelvedKettle.assumptions
    })
    expect(other.contributions.at(-1)).toMatchObject({
      kind: 'type-changed',
      body: 'other',
      previousBody: 'software'
    })
  })

  it('restores the kept fields when the Idea is retyped back into the Lifecycle as a Spark', async () => {
    const shelvedKettle = await captureShelvedIdeaWithEveryKeptField()
    const other = await parseIdeaFrom(setIdeaType(shelvedKettle, 'other'))

    const response = await setIdeaType(other, 'business')

    const business = ideaSchema.parse(response.json())
    expect(business).toMatchObject({
      ideaType: 'business',
      stage: 'spark',
      shelvedFrom: null,
      missingRequirements: [],
      scale: shelvedKettle.scale,
      firstStep: shelvedKettle.firstStep,
      problems: shelvedKettle.problems,
      questions: shelvedKettle.questions,
      assumptions: shelvedKettle.assumptions
    })
  })

  it('leaves no Shelved memory for a revive to return to', async () => {
    const shelvedKettle = await captureShelvedIdeaWithEveryKeptField()
    const other = await parseIdeaFrom(setIdeaType(shelvedKettle, 'other'))
    const refusal = await reviveIdeaOverHttp(app, cookies, other)
    const spark = await parseIdeaFrom(setIdeaType(other, 'software'))

    const response = await reviveIdeaOverHttp(app, cookies, spark)

    expect(refusal.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(refusal.json())).toMatchObject({
      title: 'Idea outside the Lifecycle'
    })
    expect(ideaSchema.parse(response.json())).toEqual(spark)
  })

  it('keeps the stage when a Lifecycle Idea gets another Lifecycle type', async () => {
    const problem = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    const spark = await captureIdea('software')
    const linked = await parseIdeaFrom(
      linkProblemOverHttp(app, cookies, spark, problem.id)
    )
    const explored = await parseIdeaFrom(
      moveStageOverHttp(app, cookies, linked, 'explored')
    )

    const response = await setIdeaType(explored, 'creative-work')

    expect(ideaSchema.parse(response.json())).toMatchObject({
      ideaType: 'creative-work',
      stage: 'explored'
    })
  })

  it('changes nothing when the Idea already has the type', async () => {
    const kettle = await captureIdea('software')

    const response = await setIdeaType(kettle, 'software')

    expect(ideaSchema.parse(response.json())).toEqual(kettle)
  })

  it('refuses an unknown type as a bad request', async () => {
    const kettle = await captureIdea('software')

    const response = await setIdeaType(kettle, 'poem')

    expect(response.statusCode).toBe(400)
    expect(await readIdeaOverHttp(app, cookies, kettle.id)).toEqual(kettle)
  })

  it('refuses a type from a version that is no longer current and changes nothing', async () => {
    const kettle = await captureIdea('software')
    const other = await parseIdeaFrom(setIdeaType(kettle, 'other'))

    const response = await setIdeaType(kettle, 'business')

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Version conflict'
    })
    expect(await readIdeaOverHttp(app, cookies, kettle.id)).toEqual(other)
  })

  it('refuses an unknown Idea as not found', async () => {
    const response = await setIdeaType(UNKNOWN_IDEA, 'software')

    expect(response.statusCode).toBe(404)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Idea not found'
    })
  })
})
