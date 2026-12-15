import type {BuildingForm} from '@alexandria/common/building-form-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import type {Scale} from '@alexandria/common/scale-schema'
import type {VillagePosition} from '@alexandria/common/village-position-schema'
import {
  type VillagePlan,
  villagePlanSchema
} from '@alexandria/common/village-plan-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {logInThroughFake} from '../../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../../auth/testing/read-session-cookie.ts'
import {captureIdeaOverHttp} from '../../ideas/testing/capture-idea-over-http.ts'
import {deleteIdeaOverHttp} from '../../ideas/testing/delete-idea-over-http.ts'
import {graduateIdeaOverHttp} from '../../ideas/testing/graduate-idea-over-http.ts'
import {KETTLE_FIRST_STEP} from '../../ideas/testing/kettle-first-step.ts'
import {KETTLE_REPOSITORY_LINK} from '../../ideas/testing/kettle-repository-link.ts'
import {KETTLE_STATEMENT} from '../../ideas/testing/kettle-statement.ts'
import {linkProblemOverHttp} from '../../ideas/testing/link-problem-over-http.ts'
import {moveStageOverHttp} from '../../ideas/testing/move-stage-over-http.ts'
import {setFirstStepOverHttp} from '../../ideas/testing/set-first-step-over-http.ts'
import {setScaleOverHttp} from '../../ideas/testing/set-scale-over-http.ts'
import {shelveIdeaOverHttp} from '../../ideas/testing/shelve-idea-over-http.ts'
import {createProblemOverHttp} from '../../problems/testing/create-problem-over-http.ts'
import {KETTLE_PROBLEM} from '../../problems/testing/kettle-problem.ts'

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

function requestVillagePlan(
  requestCookies: Record<string, string> = cookies
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'GET',
    url: '/api/village',
    cookies: requestCookies
  })
}

async function readVillagePlan(): Promise<VillagePlan> {
  return villagePlanSchema.parse((await requestVillagePlan()).json())
}

function captureIdea(): Promise<Idea> {
  return captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
}

async function sendIdeaWrite(
  response: Promise<LightMyRequestResponse>
): Promise<Idea> {
  return ideaSchema.parse((await response).json())
}

async function advanceIdea(
  idea: Idea,
  stage: LifecycleStage,
  scale: Scale
): Promise<Idea> {
  idea = await sendIdeaWrite(setScaleOverHttp(app, cookies, idea, scale))
  if (stage === 'spark') return idea
  const problem = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
  idea = await sendIdeaWrite(
    linkProblemOverHttp(app, cookies, idea, problem.id)
  )
  idea = await sendIdeaWrite(moveStageOverHttp(app, cookies, idea, 'explored'))
  if (stage === 'explored') return idea
  idea = await sendIdeaWrite(moveStageOverHttp(app, cookies, idea, 'shaped'))
  if (stage === 'shaped') return idea
  idea = await sendIdeaWrite(
    setFirstStepOverHttp(app, cookies, idea, KETTLE_FIRST_STEP)
  )
  idea = await sendIdeaWrite(moveStageOverHttp(app, cookies, idea, 'ready'))
  if (stage === 'ready') return idea
  return sendIdeaWrite(
    graduateIdeaOverHttp(app, cookies, idea, KETTLE_REPOSITORY_LINK)
  )
}

async function readBuildingOf(idea: Pick<Idea, 'id'>) {
  const {buildings} = await readVillagePlan()
  return buildings.find(({ideaId}) => ideaId === idea.id)
}

async function readPositions(): Promise<Map<string, VillagePosition>> {
  const {buildings} = await readVillagePlan()
  return new Map(buildings.map(({ideaId, position}) => [ideaId, position]))
}

describe('GET /api/village', () => {
  it('plans an empty Village for an empty collection', async () => {
    const response = await requestVillagePlan()

    expect(response.statusCode).toBe(200)
    expect(villagePlanSchema.parse(response.json())).toEqual({
      neighbourhoods: [],
      buildings: [],
      scenery: [],
      paths: []
    })
  })

  it('lays every Idea as a Brick on a plot of its own in the Brickyard', async () => {
    const kettle = await captureIdea()
    const teapot = await captureIdeaOverHttp(
      app,
      cookies,
      'A teapot that keeps tea warm',
      undefined,
      'other'
    )

    const plan = await readVillagePlan()

    expect(plan.buildings).toEqual([
      expect.objectContaining({
        ideaId: kettle.id,
        form: 'brick',
        homeProblemId: null
      }),
      expect.objectContaining({
        ideaId: teapot.id,
        form: 'scenery',
        homeProblemId: null
      })
    ])
    const [first, second] = plan.buildings
    expect(first?.position).not.toEqual(second?.position)
  })

  it('keeps every Building on its plot while Ideas are added and deleted', async () => {
    const kettle = await captureIdea()
    const teapot = await captureIdea()
    const beforeArrival = await readPositions()
    const mug = await captureIdea()
    const afterArrival = await readPositions()

    await deleteIdeaOverHttp(app, cookies, kettle)
    const afterDelete = await readPositions()

    expect(afterArrival.get(kettle.id)).toEqual(beforeArrival.get(kettle.id))
    expect(afterArrival.get(teapot.id)).toEqual(beforeArrival.get(teapot.id))
    expect([...beforeArrival.values()]).not.toContainEqual(
      afterArrival.get(mug.id)
    )
    expect(afterDelete).toEqual(
      new Map([
        [teapot.id, afterArrival.get(teapot.id)],
        [mug.id, afterArrival.get(mug.id)]
      ])
    )
  })

  it('gives a freed plot to the next new arrival, not to an Idea that has a plot', async () => {
    const kettle = await captureIdea()
    const teapot = await captureIdea()
    const mug = await captureIdea()
    const before = await readPositions()
    await deleteIdeaOverHttp(app, cookies, kettle)
    const afterDelete = await readPositions()

    const cup = await captureIdea()
    const afterArrival = await readPositions()

    expect(afterDelete.get(teapot.id)).toEqual(before.get(teapot.id))
    expect(afterDelete.get(mug.id)).toEqual(before.get(mug.id))
    expect(afterArrival.get(cup.id)).toEqual(before.get(kettle.id))
    expect(afterArrival.get(mug.id)).toEqual(before.get(mug.id))
  })

  it('keeps the plots of Ideas that arrived together in the order they were captured', async () => {
    const kettle = await captureIdea()
    const teapot = await captureIdea()
    const before = await readPositions()
    await deleteIdeaOverHttp(app, cookies, kettle)
    await deleteIdeaOverHttp(app, cookies, teapot)
    await readVillagePlan()

    const mug = await captureIdea()
    const cup = await captureIdea()
    const after = await readPositions()

    expect(after.get(mug.id)).toEqual(before.get(kettle.id))
    expect(after.get(cup.id)).toEqual(before.get(teapot.id))
  })

  const FORMS: [LifecycleStage, Scale, BuildingForm][] = [
    ['spark', 'small', 'brick'],
    ['spark', 'large', 'brick'],
    ['explored', 'small', 'construction-site'],
    ['explored', 'large', 'construction-site'],
    ['shaped', 'small', 'hut'],
    ['ready', 'small', 'house'],
    ['graduated', 'small', 'mansion'],
    ['shaped', 'large', 'supermarket'],
    ['ready', 'large', 'skyscraper'],
    ['graduated', 'large', 'tower-complex']
  ]

  it.each(FORMS)(
    'builds a %s Idea of %s Scale as a %s',
    async (stage, scale, form) => {
      const idea = await advanceIdea(await captureIdea(), stage, scale)

      expect(await readBuildingOf(idea)).toEqual(
        expect.objectContaining({form})
      )
    }
  )

  it.each(FORMS.filter(([stage]) => stage !== 'graduated'))(
    'keeps a %s Idea of %s Scale a %s once it is Shelved',
    async (stage, scale, form) => {
      const idea = await advanceIdea(await captureIdea(), stage, scale)
      const shelved = await sendIdeaWrite(
        shelveIdeaOverHttp(app, cookies, idea)
      )

      expect(shelved.stage).toBe('shelved')
      expect(await readBuildingOf(idea)).toEqual(
        expect.objectContaining({form})
      )
    }
  )

  it('shows an Other Idea as scenery', async () => {
    const teapot = await captureIdeaOverHttp(
      app,
      cookies,
      'A teapot that keeps tea warm',
      undefined,
      'other'
    )

    expect(await readBuildingOf(teapot)).toEqual(
      expect.objectContaining({form: 'scenery', colourKey: 'other'})
    )
  })

  it('keys every Building to the colour of its Idea Type', async () => {
    const ideaTypes = [
      'software',
      'physical-product',
      'business',
      'creative-work'
    ] as const
    const ideas = await Promise.all(
      ideaTypes.map((ideaType) =>
        captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT, undefined, ideaType)
      )
    )

    const {buildings} = await readVillagePlan()

    expect(buildings.map(({ideaId, colourKey}) => [ideaId, colourKey])).toEqual(
      ideas.map(({id, ideaType}) => [id, ideaType])
    )
  })

  it('rebuilds a Building on the same plot when its Idea changes stage', async () => {
    const kettle = await captureIdea()
    const before = await readBuildingOf(kettle)

    await advanceIdea(kettle, 'explored', 'small')
    const after = await readBuildingOf(kettle)

    expect(before?.form).toBe('brick')
    expect(after?.form).toBe('construction-site')
    expect(after?.position).toEqual(before?.position)
  })

  it('refuses a Village Plan without a session', async () => {
    const response = await requestVillagePlan({})

    expect(response.statusCode).toBe(401)
  })
})
