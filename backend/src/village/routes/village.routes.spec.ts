import type {BuildingForm} from '@alexandria/common/building-form-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import type {Scale} from '@alexandria/common/scale-schema'
import type {VillagePosition} from '@alexandria/common/village-position-schema'
import {
  type VillagePlan,
  villagePlanSchema
} from '@alexandria/common/village-plan-schema'
import type {Neighbourhood} from '@alexandria/common/neighbourhood-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {RoadStage} from '@alexandria/common/road-stage-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {logInThroughFake} from '../../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../../auth/testing/read-session-cookie.ts'
import {advanceIdeaOverHttp} from '../../ideas/testing/advance-idea-over-http.ts'
import {captureIdeaOverHttp} from '../../ideas/testing/capture-idea-over-http.ts'
import {deleteIdeaOverHttp} from '../../ideas/testing/delete-idea-over-http.ts'
import {KETTLE_STATEMENT} from '../../ideas/testing/kettle-statement.ts'
import {linkProblemOverHttp} from '../../ideas/testing/link-problem-over-http.ts'
import {mergeIdeasOverHttp} from '../../ideas/testing/merge-ideas-over-http.ts'
import {moveStageOverHttp} from '../../ideas/testing/move-stage-over-http.ts'
import {renameIdeaOverHttp} from '../../ideas/testing/rename-idea-over-http.ts'
import {reviveIdeaOverHttp} from '../../ideas/testing/revive-idea-over-http.ts'
import {shelveIdeaOverHttp} from '../../ideas/testing/shelve-idea-over-http.ts'
import {uniqueTitle} from '../../ideas/testing/unique-title.ts'
import {unlinkProblemOverHttp} from '../../ideas/testing/unlink-problem-over-http.ts'
import {createProblemOverHttp} from '../../problems/testing/create-problem-over-http.ts'
import {deleteProblemOverHttp} from '../../problems/testing/delete-problem-over-http.ts'
import {KETTLE_PROBLEM} from '../../problems/testing/kettle-problem.ts'
import {renameProblemOverHttp} from '../../problems/testing/rename-problem-over-http.ts'
import '../../shared/testing/use-real-timers-after-each.ts'
import {readVillagePlanOverHttp} from '../testing/read-village-plan-over-http.ts'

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

function readVillagePlan(): Promise<VillagePlan> {
  return readVillagePlanOverHttp(app, cookies)
}

function captureIdea(): Promise<Idea> {
  return captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
}

async function sendIdeaWrite(
  response: Promise<LightMyRequestResponse>
): Promise<Idea> {
  return ideaSchema.parse((await response).json())
}

async function readBuildingOf(idea: Pick<Idea, 'id'>) {
  const {buildings} = await readVillagePlan()
  return buildings.find(({ideaId}) => ideaId === idea.id)
}

async function captureIdeas(count: number): Promise<Idea[]> {
  const ideas: Idea[] = []
  for (let captured = 0; captured < count; captured += 1) {
    ideas.push(await captureIdea())
  }
  return ideas
}

async function captureIdeasAt(
  stage: LifecycleStage,
  count: number
): Promise<Idea[]> {
  const ideas: Idea[] = []
  for (const spark of await captureIdeas(count)) {
    ideas.push(await advanceIdeaOverHttp(app, cookies, spark, stage))
  }
  return ideas
}

async function readRoadStage(): Promise<RoadStage> {
  return (await readVillagePlan()).roadStage
}

function createProblem(title?: string): Promise<Problem> {
  return createProblemOverHttp(app, cookies, KETTLE_PROBLEM, title)
}

function linkProblem(
  idea: Pick<Idea, 'id' | 'version'>,
  problem: Pick<Problem, 'id'>
): Promise<Idea> {
  return sendIdeaWrite(linkProblemOverHttp(app, cookies, idea, problem.id))
}

function unlinkProblem(
  idea: Pick<Idea, 'id' | 'version'>,
  problem: Pick<Problem, 'id'>
): Promise<Idea> {
  return sendIdeaWrite(unlinkProblemOverHttp(app, cookies, idea, problem.id))
}

async function captureIdeaIn(problem: Pick<Problem, 'id'>): Promise<Idea> {
  return linkProblem(await captureIdea(), problem)
}

function captureIdeasIn(
  problem: Pick<Problem, 'id'>,
  count: number
): Promise<Idea[]> {
  return Promise.all(Array.from({length: count}, () => captureIdeaIn(problem)))
}

async function readNeighbourhoodOf(problem: Pick<Problem, 'id'>) {
  const {neighbourhoods} = await readVillagePlan()
  return neighbourhoods.find(({problemId}) => problemId === problem.id)
}

// How many rings out from the first Neighbourhood each one lies, in Village
// units.
function measureRingDistances(
  neighbourhoods: Pick<Neighbourhood, 'position'>[]
): number[] {
  const [centre] = neighbourhoods
  return neighbourhoods.map(({position}) =>
    centre === undefined
      ? 0
      : Math.max(
          Math.abs(position.x - centre.position.x),
          Math.abs(position.z - centre.position.z)
        )
  )
}

async function readPositions(): Promise<Map<string, VillagePosition>> {
  return mapPositions(await readVillagePlan())
}

function mapPositions({buildings}: VillagePlan): Map<string, VillagePosition> {
  return new Map(buildings.map(({ideaId, position}) => [ideaId, position]))
}

// Only for Ideas nothing has changed since they were linked to their Problem.
async function deleteIdeas(ideaIds: string[]): Promise<void> {
  for (const id of ideaIds) {
    const response = await deleteIdeaOverHttp(app, cookies, {id, version: 2})
    expect(response.statusCode).toBe(204)
  }
}

describe('GET /api/village', () => {
  it('plans an empty Village for an empty collection', async () => {
    const response = await requestVillagePlan()

    expect(response.statusCode).toBe(200)
    expect(villagePlanSchema.parse(response.json())).toEqual({
      neighbourhoods: [],
      buildings: [],
      scenery: [],
      paths: [],
      roadStage: 'dirt'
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

  it('moves the outermost Bricks into free Plots once the Brickyard fits in fewer rows', async () => {
    const [kettle, teapot, ...others] = await captureIdeas(10)
    const [leaving, jug] = others.splice(-2)
    if (!kettle || !teapot || !leaving || !jug) throw new Error('Too few Ideas')
    await readVillagePlan()
    await deleteIdeaOverHttp(app, cookies, leaving)
    // Captured last, but on the plot before the jug's.
    const cup = await captureIdea()
    const before = await readPositions()

    await deleteIdeaOverHttp(app, cookies, kettle)
    const inTwoRows = await readPositions()
    await deleteIdeaOverHttp(app, cookies, teapot)
    const inOneRow = await readPositions()

    expect(inTwoRows.get(jug.id)).toEqual(before.get(jug.id))
    expect(inOneRow).toEqual(
      new Map([
        ...others.map(({id}) => [id, before.get(id)] as const),
        [cup.id, before.get(kettle.id)],
        [jug.id, before.get(teapot.id)]
      ])
    )
    expect(await readPositions()).toEqual(inOneRow)
  })

  const FORMS_BY_STAGE_AND_SCALE: [
    LifecycleStage,
    Scale | null,
    BuildingForm
  ][] = [
    ['spark', null, 'brick'],
    ['spark', 'small', 'brick'],
    ['spark', 'large', 'brick'],
    ['explored', null, 'construction-site'],
    ['explored', 'small', 'construction-site'],
    ['explored', 'large', 'construction-site'],
    ['shaped', 'small', 'hut'],
    ['ready', 'small', 'house'],
    ['graduated', 'small', 'mansion'],
    ['shaped', 'large', 'supermarket'],
    ['ready', 'large', 'skyscraper'],
    ['graduated', 'large', 'tower-complex']
  ]

  it.each(FORMS_BY_STAGE_AND_SCALE)(
    'builds a %s Idea with Scale %s as a %s',
    async (stage, scale, form) => {
      const idea = await advanceIdeaOverHttp(
        app,
        cookies,
        await captureIdea(),
        stage,
        scale
      )

      expect(await readBuildingOf(idea)).toEqual(
        expect.objectContaining({form})
      )
    }
  )

  it.each(FORMS_BY_STAGE_AND_SCALE.filter(([stage]) => stage !== 'graduated'))(
    'keeps a %s Idea with Scale %s a %s once it is Shelved',
    async (stage, scale, form) => {
      const idea = await advanceIdeaOverHttp(
        app,
        cookies,
        await captureIdea(),
        stage,
        scale
      )
      const shelved = await sendIdeaWrite(
        shelveIdeaOverHttp(app, cookies, idea)
      )

      expect(shelved.stage).toBe('shelved')
      expect(await readBuildingOf(idea)).toEqual(
        expect.objectContaining({form, shelved: true})
      )
    }
  )

  it('flags the Building of an Idea as Shelved only until the Idea is revived', async () => {
    const kettle = await advanceIdeaOverHttp(
      app,
      cookies,
      await captureIdea(),
      'explored'
    )
    const active = await readBuildingOf(kettle)
    const shelvedKettle = await sendIdeaWrite(
      shelveIdeaOverHttp(app, cookies, kettle)
    )
    const shelved = await readBuildingOf(kettle)
    await reviveIdeaOverHttp(app, cookies, shelvedKettle)

    expect(active?.shelved).toBe(false)
    expect(shelved).toEqual({
      ...active,
      shelved: true,
      hoverDetails: 'Software · Shelved from Explored'
    })
    expect(await readBuildingOf(kettle)).toEqual(active)
  })

  it('describes a Building by its Title, Idea Type and stage', async () => {
    const kettle = await advanceIdeaOverHttp(
      app,
      cookies,
      await captureIdeaOverHttp(
        app,
        cookies,
        KETTLE_STATEMENT,
        undefined,
        'physical-product'
      ),
      'ready'
    )

    expect(await readBuildingOf(kettle)).toEqual(
      expect.objectContaining({
        title: kettle.title,
        hoverDetails: 'Physical Product · Ready'
      })
    )
  })

  it('names the stage a Shelved Building left in its description', async () => {
    const kettle = await advanceIdeaOverHttp(
      app,
      cookies,
      await captureIdea(),
      'explored'
    )
    await shelveIdeaOverHttp(app, cookies, kettle)

    expect(await readBuildingOf(kettle)).toEqual(
      expect.objectContaining({
        title: kettle.title,
        hoverDetails: 'Software · Shelved from Explored'
      })
    )
  })

  it('describes an Other Building by its Title and Idea Type alone', async () => {
    const teapot = await captureIdeaOverHttp(
      app,
      cookies,
      'A teapot that keeps tea warm',
      undefined,
      'other'
    )

    expect(await readBuildingOf(teapot)).toEqual(
      expect.objectContaining({
        title: teapot.title,
        hoverDetails: 'Other'
      })
    )
  })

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
    const kettle = await captureIdeaIn(await createProblem())
    const before = await readBuildingOf(kettle)

    await moveStageOverHttp(app, cookies, kettle, 'explored')
    const after = await readBuildingOf(kettle)

    expect(before?.form).toBe('brick')
    expect(after?.form).toBe('construction-site')
    expect(after?.position).toEqual(before?.position)
  })

  it('gives each Idea a variation seed of its own that later plans repeat', async () => {
    const ideas = await captureIdeas(10)
    const readSeeds = async () =>
      new Map(
        (await readVillagePlan()).buildings.map(({ideaId, variationSeed}) => [
          ideaId,
          variationSeed
        ])
      )

    const seeds = await readSeeds()

    expect(new Set(seeds.keys())).toEqual(new Set(ideas.map(({id}) => id)))
    expect(new Set(seeds.values()).size).toBe(ideas.length)
    expect(await readSeeds()).toEqual(seeds)
  })

  it('keeps the variation seed of an Idea that changes', async () => {
    const problem = await createProblem()
    const kettle = await captureIdea()
    const before = await readBuildingOf(kettle)

    const renamed = await sendIdeaWrite(
      renameIdeaOverHttp(app, cookies, kettle, uniqueTitle())
    )
    const linked = await linkProblem(renamed, problem)
    await advanceIdeaOverHttp(app, cookies, linked, 'shaped', 'large')
    const after = await readBuildingOf(kettle)

    expect(after?.title).not.toBe(before?.title)
    expect(after?.homeProblemId).toBe(problem.id)
    expect(after?.form).toBe('supermarket')
    expect(before?.variationSeed).toBeTypeOf('number')
    expect(after?.variationSeed).toBe(before?.variationSeed)
  })

  it('gathers the Ideas that address a Problem in a Neighbourhood named after it', async () => {
    const problem = await createProblem('Cold tea')
    const kettle = await captureIdeaIn(problem)
    const teapot = await captureIdeaIn(problem)

    const plan = await readVillagePlan()

    expect(
      plan.neighbourhoods.map(({problemId, title}) => ({problemId, title}))
    ).toEqual([{problemId: problem.id, title: 'Cold tea'}])
    expect(plan.buildings).toEqual([
      expect.objectContaining({ideaId: kettle.id, homeProblemId: problem.id}),
      expect.objectContaining({ideaId: teapot.id, homeProblemId: problem.id})
    ])
    const [first, second] = plan.buildings
    expect(first?.position).not.toEqual(second?.position)
  })

  it('shows no Neighbourhood for a Problem no Idea addresses', async () => {
    await createProblem()

    expect((await readVillagePlan()).neighbourhoods).toEqual([])
  })

  it('names a Neighbourhood after its Problem once the Problem is renamed', async () => {
    const problem = await createProblem('Cold tea')
    await captureIdeaIn(problem)
    const before = await readNeighbourhoodOf(problem)

    await renameProblemOverHttp(app, cookies, problem, 'Lukewarm tea')

    expect(await readNeighbourhoodOf(problem)).toEqual({
      problemId: problem.id,
      title: 'Lukewarm tea',
      position: before?.position
    })
  })

  it('lays Ideas without a Problem in the Brickyard at the edge of the Village', async () => {
    const problems = await Promise.all([createProblem(), createProblem()])
    for (const problem of problems) {
      await captureIdeaIn(problem)
      await captureIdeaIn(problem)
    }
    const kettle = await captureIdea()
    const teapot = await captureIdea()

    const plan = await readVillagePlan()

    const brickyard = plan.buildings.filter(
      ({homeProblemId}) => homeProblemId === null
    )
    const neighbourhoodPositions = [
      ...plan.neighbourhoods.map(({position}) => position),
      ...plan.buildings
        .filter(({homeProblemId}) => homeProblemId !== null)
        .map(({position}) => position)
    ]
    expect(brickyard.map(({ideaId}) => ideaId)).toEqual([kettle.id, teapot.id])
    const villageFront = Math.min(...neighbourhoodPositions.map(({z}) => z))
    for (const {position} of brickyard) {
      expect(position.z).toBeLessThan(villageFront)
    }
  })

  it('homes an Idea in the Problem it was linked to first', async () => {
    const first = await createProblem()
    const second = await createProblem()
    vi.useFakeTimers({toFake: ['Date']})
    vi.setSystemTime(Date.parse('2026-03-01T09:00:00Z'))
    const kettle = await captureIdeaIn(second)
    vi.setSystemTime(Date.parse('2026-03-02T09:00:00Z'))
    await linkProblem(kettle, first)

    const plan = await readVillagePlan()

    expect(plan.buildings).toEqual([
      expect.objectContaining({ideaId: kettle.id, homeProblemId: second.id})
    ])
    expect(plan.neighbourhoods.map(({problemId}) => problemId)).toEqual([
      second.id
    ])
  })

  it('homes an Idea linked to several Problems at once in the first by Title', async () => {
    const tea = await createProblem('Tea goes cold')
    const coffee = await createProblem('Coffee goes cold')
    vi.useFakeTimers({toFake: ['Date']})
    vi.setSystemTime(Date.parse('2026-03-01T09:00:00Z'))
    const response = await app.inject({
      method: 'POST',
      url: '/api/ideas',
      cookies,
      payload: {
        title: uniqueTitle(),
        coreStatement: KETTLE_STATEMENT,
        ideaType: 'software',
        problemIds: [tea.id, coffee.id]
      }
    })
    const kettle = ideaSchema.parse(response.json())

    expect(await readBuildingOf(kettle)).toEqual(
      expect.objectContaining({homeProblemId: coffee.id})
    )
  })

  it('moves an Idea from the Brickyard into the Neighbourhood of its first Problem', async () => {
    const problem = await createProblem()
    const kettle = await captureIdea()
    const before = await readBuildingOf(kettle)

    await linkProblem(kettle, problem)
    const after = await readBuildingOf(kettle)

    expect(before?.homeProblemId).toBeNull()
    expect(after?.homeProblemId).toBe(problem.id)
    expect(after?.position).not.toEqual(before?.position)
  })

  it('moves an Idea to its next home when its home link is removed', async () => {
    const first = await createProblem()
    const second = await createProblem()
    vi.useFakeTimers({toFake: ['Date']})
    vi.setSystemTime(Date.parse('2026-03-01T09:00:00Z'))
    let kettle = await captureIdeaIn(first)
    vi.setSystemTime(Date.parse('2026-03-02T09:00:00Z'))
    kettle = await linkProblem(kettle, second)
    const inFirst = await readBuildingOf(kettle)

    kettle = await unlinkProblem(kettle, first)
    const inSecond = await readBuildingOf(kettle)
    await unlinkProblem(kettle, second)
    const inBrickyard = await readBuildingOf(kettle)

    expect(inFirst?.homeProblemId).toBe(first.id)
    expect(inSecond?.homeProblemId).toBe(second.id)
    expect(inBrickyard?.homeProblemId).toBeNull()
    expect(inBrickyard?.position).not.toEqual(inSecond?.position)
  })

  it('gives up the place of an emptied Neighbourhood, which returns like a new one', async () => {
    const problem = await createProblem()
    const kettle = await captureIdeaIn(problem)
    const before = await readVillagePlan()

    const unlinked = await unlinkProblem(kettle, problem)
    const emptied = await readVillagePlan()
    const newcomer = await createProblem()
    await captureIdeaIn(newcomer)
    await readVillagePlan()
    await linkProblem(unlinked, problem)
    const after = await readVillagePlan()

    expect(findCellsOf(before, problem)).toEqual(['0,0'])
    expect(emptied.neighbourhoods).toEqual([])
    expect(findCellsOf(after, newcomer)).toEqual(['0,0'])
    expect(findCellsOf(after, problem)).toEqual(['1,0'])
  })

  it('places each new Neighbourhood further out than the ones before it', async () => {
    const arrivals: Neighbourhood[] = []
    // The first ring around the centre holds five Neighbourhoods, so the
    // seventh opens the second.
    for (let count = 0; count < 7; count += 1) {
      const problem = await createProblem()
      await captureIdeaIn(problem)
      const arrival = await readNeighbourhoodOf(problem)
      if (arrival !== undefined) arrivals.push(arrival)
    }

    const {neighbourhoods} = await readVillagePlan()

    expect(neighbourhoods).toEqual(arrivals)
    const distances = measureRingDistances(arrivals)
    expect(distances[1]).toBeGreaterThan(0)
    expect(distances[6]).toBeGreaterThan(distances[5] ?? Infinity)
    expect(distances).toEqual([...distances].sort((a, b) => a - b))
  })

  it('places Neighbourhoods that appear together in the order their Problems were created', async () => {
    const older = await createProblem()
    const newer = await createProblem()
    await captureIdeaIn(newer)
    await captureIdeaIn(older)

    const {neighbourhoods} = await readVillagePlan()

    expect(neighbourhoods.map(({problemId}) => problemId)).toEqual([
      older.id,
      newer.id
    ])
    expect(measureRingDistances(neighbourhoods)[1]).toBeGreaterThan(0)
  })

  it('keeps every Building and Neighbourhood in place while Ideas are added, promoted and deleted', async () => {
    const problem = await createProblem()
    const kettle = await captureIdeaIn(problem)
    const teapot = await captureIdeaIn(problem)
    const loose = await captureIdea()
    const before = await readVillagePlan()

    const mug = await captureIdeaIn(problem)
    await captureIdea()
    await moveStageOverHttp(app, cookies, teapot, 'explored')
    const shelved = await sendIdeaWrite(shelveIdeaOverHttp(app, cookies, loose))
    await deleteIdeaOverHttp(app, cookies, kettle)
    const otherProblem = await createProblem()
    await captureIdeaIn(otherProblem)
    const after = await readVillagePlan()

    const positionsBefore = new Map(
      before.buildings.map(({ideaId, position}) => [ideaId, position])
    )
    for (const idea of [teapot, loose]) {
      expect(
        after.buildings.find(({ideaId}) => ideaId === idea.id)?.position
      ).toEqual(positionsBefore.get(idea.id))
    }
    expect(
      after.buildings.find(({ideaId}) => ideaId === mug.id)?.position
    ).not.toEqual(positionsBefore.get(teapot.id))
    expect(shelved.stage).toBe('shelved')
    expect(after.neighbourhoods[0]).toEqual(before.neighbourhoods[0])
  })

  it('leaves a plot freed in a Neighbourhood open until a new Idea takes it', async () => {
    const problem = await createProblem()
    const ideas = await captureIdeasIn(problem, 10)
    const third = ideas[2]
    if (third === undefined) throw new Error('Too few Ideas')
    const before = await readPositions()

    await deleteIdeaOverHttp(app, cookies, third)
    const afterLeaving = await readPositions()
    const cup = await captureIdeaIn(problem)
    const after = await readPositions()

    const staying = [...before].filter(([ideaId]) => ideaId !== third.id)
    expect(afterLeaving).toEqual(new Map(staying))
    expect(after).toEqual(new Map([...staying, [cup.id, before.get(third.id)]]))
  })

  it('grows a Neighbourhood into the cell beside it from its 17th Idea on', async () => {
    const crowded = await createProblem()
    await captureIdeasIn(crowded, 16)
    const neighbour = await createProblem()
    await captureIdeaIn(neighbour)
    const before = await readVillagePlan()

    await captureIdeaIn(crowded)
    const after = await readVillagePlan()

    expect(findCellsOf(before, crowded)).toEqual(['0,0'])
    expect(findCellsOf(before, neighbour)).toEqual(['1,0'])
    expect(findCellsOf(after, crowded)).toEqual(['0,0', '0,1'])
    expect(after.buildings).toEqual(expect.arrayContaining(before.buildings))
    expect(countPlots(after)).toBe(18)
  })

  it('grows a crowded Neighbourhood before it places a new one', async () => {
    const crowded = await createProblem()
    await captureIdeasIn(crowded, 16)
    await readVillagePlan()

    const newcomer = await createProblem()
    await captureIdeaIn(newcomer)
    await captureIdeaIn(crowded)
    const plan = await readVillagePlan()

    expect(findCellsOf(plan, crowded)).toEqual(['0,0', '1,0'])
    expect(findCellsOf(plan, newcomer)).toEqual(['1,1'])
  })

  it('keeps a Neighbourhood in one piece however many Ideas it holds', async () => {
    const crowded = await createProblem()
    const neighbour = await createProblem()
    await captureIdeasIn(crowded, 49)
    await captureIdeaIn(neighbour)

    const plan = await readVillagePlan()

    expect(findCellsOf(plan, crowded)).toEqual(['0,0', '1,0', '1,1', '0,1'])
    expect(findCellsOf(plan, neighbour)).toEqual(['-1,1'])
    expect(countPlots(plan)).toBe(50)
  })

  it('names a Neighbourhood of several cells once, in their middle', async () => {
    const problem = await createProblem('Cold tea')
    await captureIdeasIn(problem, 17)

    expect((await readVillagePlan()).neighbourhoods).toEqual([
      {problemId: problem.id, title: 'Cold tea', position: {x: 9, z: 0}}
    ])
  })

  it('gives up the cell a Neighbourhood no longer needs, with the path to it', async () => {
    const problem = await createProblem()
    await captureIdeasIn(problem, 16)
    await readVillagePlan()
    const last = await captureIdeaIn(problem)
    const crowded = await readVillagePlan()

    await deleteIdeaOverHttp(app, cookies, last)
    const thinned = await readVillagePlan()
    const otherProblem = await createProblem()
    await captureIdeaIn(otherProblem)
    const after = await readVillagePlan()

    expect(findPathEnds(crowded, {x: 0, z: 0})).toContainEqual({x: 18, z: 0})
    expect(findPathEnds(thinned, {x: 0, z: 0})).not.toContainEqual({
      x: 18,
      z: 0
    })
    expect(thinned.neighbourhoods).toEqual([
      expect.objectContaining({position: {x: 0, z: 0}})
    ])
    expect(findCellsOf(after, problem)).toEqual(['0,0'])
    expect(findCellsOf(after, otherProblem)).toEqual(['1,0'])
  })

  it('gives up an emptied cell in the middle once the cells beyond it can move together', async () => {
    const problem = await createProblem()
    await captureIdeasIn(problem, 17)
    await readVillagePlan()
    for (let count = 0; count < 2; count += 1) {
      await captureIdeaIn(await createProblem())
      await readVillagePlan()
    }
    await captureIdeasIn(problem, 18)
    const before = await readVillagePlan()
    const [middle, right, left] = ['0,0', '1,0', '-1,0'].map((cell) =>
      listIdeaIdsIn(before, problem, cell)
    )
    if (!middle || !right || !left) throw new Error('Too few cells')

    await deleteIdeas([...middle, ...right.slice(0, 11)])
    const after = await readVillagePlan()

    expect(left).toHaveLength(3)
    expect(findCellsOf(after, problem)).toEqual(['1,0'])
    const positionsBefore = mapPositions(before)
    const positionsAfter = mapPositions(after)
    const findBefore = (ideaId: string) => positionsBefore.get(ideaId)
    const findAfter = (ideaId: string) => positionsAfter.get(ideaId)
    expect(right.slice(11).map(findAfter)).toEqual(
      right.slice(11).map(findBefore)
    )
    expect(left.map(findAfter)).toEqual(right.slice(0, 3).map(findBefore))
  })

  it('brings Buildings scattered over nearly empty cells together in one', async () => {
    const problem = await createProblem()
    await captureIdeasIn(problem, 34)
    const before = await readVillagePlan()
    const cells = findCellsOf(before, problem)
    const leaving = cells.flatMap((cell) =>
      listIdeaIdsIn(before, problem, cell).slice(2)
    )

    await deleteIdeas(leaving)
    const after = await readVillagePlan()

    expect(cells).toEqual(['0,0', '1,0', '1,1'])
    expect(findCellsOf(after, problem)).toEqual(['0,0'])
    expect(after.buildings).toHaveLength(6)
    expect(countPlots(after)).toBe(6)
    for (const ideaId of listIdeaIdsIn(before, problem, '0,0').slice(0, 2)) {
      expect(mapPositions(after).get(ideaId)).toEqual(
        mapPositions(before).get(ideaId)
      )
    }
    expect(await readVillagePlan()).toEqual(after)
  })

  it('moves only the neighbour with the fewest Buildings to make room for a crowded Neighbourhood', async () => {
    const crowded = await createProblem()
    await captureIdeasIn(crowded, 16)
    const others: Problem[] = []
    // Fills the ring around the centre: the third of them stands at its top.
    for (const buildingCount of [2, 1, 2, 1, 3]) {
      const problem = await createProblem()
      await captureIdeasIn(problem, buildingCount)
      await readVillagePlan()
      others.push(problem)
    }
    const smallest = others[2] ?? crowded
    const [east] = others
    if (east !== undefined) await captureIdeaIn(east)
    const before = await readVillagePlan()

    await captureIdeaIn(crowded)
    const after = await readVillagePlan()

    expect(others.map((problem) => findCellsOf(before, problem))).toEqual([
      ['1,0'],
      ['1,1'],
      ['0,1'],
      ['-1,1'],
      ['-1,0']
    ])
    expect(findCellsOf(after, crowded)).toEqual(['0,0', '0,1'])
    expect(findCellsOf(after, smallest)).toEqual(['2,0'])
    const findStaying = ({buildings}: VillagePlan) =>
      buildings.filter(({homeProblemId}) => homeProblemId !== smallest.id)
    expect(findStaying(after)).toEqual(
      expect.arrayContaining(findStaying(before))
    )
    expect(countPlots(after)).toBe(27)
    expect(await readVillagePlan()).toEqual(after)
  })

  it('lets a crowded Neighbourhood take the place an emptied one gave up', async () => {
    const crowded = await createProblem()
    await captureIdeasIn(crowded, 16)
    const others: Problem[] = []
    let lastArrival = await captureIdea()
    for (let count = 0; count < 5; count += 1) {
      const problem = await createProblem()
      lastArrival = await captureIdeaIn(problem)
      await readVillagePlan()
      others.push(problem)
    }
    const emptied = others[4] ?? crowded
    const returning = await unlinkProblem(lastArrival, emptied)

    await captureIdeaIn(crowded)
    const whileEmpty = await readVillagePlan()
    await linkProblem(returning, emptied)
    const after = await readVillagePlan()

    expect(findCellsOf(whileEmpty, crowded)).toEqual(['0,0', '-1,0'])
    expect(
      others.slice(0, 4).map((problem) => findCellsOf(whileEmpty, problem))
    ).toEqual([['1,0'], ['1,1'], ['0,1'], ['-1,1']])
    expect(findCellsOf(after, emptied)).toEqual(['2,0'])
  })

  it('moves a neighbour of several cells as a whole', async () => {
    const crowded = await createProblem()
    const spread = await createProblem()
    const largest = await createProblem()
    await captureIdeasIn(crowded, 16)
    await readVillagePlan()
    await captureIdeasIn(spread, 17)
    await readVillagePlan()
    await captureIdeasIn(largest, 33)
    const before = await readVillagePlan()

    await captureIdeaIn(crowded)
    const after = await readVillagePlan()

    const findSpread = ({buildings}: VillagePlan) =>
      buildings
        .filter(({homeProblemId}) => homeProblemId === spread.id)
        .map(({position}) => position)
    expect(findCellsOf(before, spread)).toEqual(['1,0', '1,1'])
    expect(findCellsOf(before, largest)).toEqual(['0,1', '-1,1', '-1,0'])
    expect(findCellsOf(after, crowded)).toEqual(['0,0', '1,0'])
    expect(findCellsOf(after, spread)).toEqual(['1,1', '1,2'])
    expect(findSpread(after)).toEqual(
      findSpread(before).map(({x, z}) => ({x, z: z + 18}))
    )
    expect(findCellsOf(after, largest)).toEqual(['0,1', '-1,1', '-1,0'])
    expect(countPlots(after)).toBe(67)
  })

  it('grows a Neighbourhood past a cell that would wrap its neighbour', async () => {
    const crowded = await createProblem()
    await captureIdeasIn(crowded, 17)
    await readVillagePlan()
    const enclosed = await createProblem()
    await captureIdeaIn(enclosed)
    await readVillagePlan()
    await captureIdeasIn(crowded, 111)
    const before = await readVillagePlan()

    await captureIdeaIn(crowded)
    const after = await readVillagePlan()

    const cellsAround = [
      ...['0,0', '1,0', '0,1', '-1,1', '-1,0'],
      ...['2,0', '2,1', '2,2']
    ]
    expect(findCellsOf(before, crowded)).toEqual(cellsAround)
    expect(findCellsOf(before, enclosed)).toEqual(['1,1'])
    expect(findCellsOf(after, crowded)).toEqual([...cellsAround, '0,2'])
    expect(findCellsOf(after, enclosed)).toEqual(['1,1'])
    expect(countPlots(after)).toBe(130)
  }, 20_000)

  it('closes a gap with the Neighbourhood furthest out, which keeps its plots', async () => {
    const [first, second, third] = [
      await createProblem(),
      await createProblem(),
      await createProblem()
    ]
    const leaving = await captureIdeaIn(first)
    await captureIdeaIn(second)
    const [kettle, teapot, mug] = [
      await captureIdeaIn(third),
      await captureIdeaIn(third),
      await captureIdeaIn(third)
    ]
    await deleteIdeaOverHttp(app, cookies, teapot)
    const before = await readVillagePlan()

    await deleteIdeaOverHttp(app, cookies, leaving)
    const after = await readVillagePlan()

    expect(findCellsOf(before, third)).toEqual(['1,1'])
    expect(findCellsOf(after, second)).toEqual(['1,0'])
    expect(findCellsOf(after, third)).toEqual(['0,0'])
    for (const {id} of [kettle, mug]) {
      const {x, z} = mapPositions(before).get(id) ?? {x: 0, z: 0}
      expect(mapPositions(after).get(id)).toEqual({x: x - 18, z: z - 18})
    }
    expect(await readVillagePlan()).toEqual(after)
  })

  it('moves a Neighbourhood of several cells as a whole into the closest gap it fits', async () => {
    const leaving: Idea[] = []
    for (let count = 0; count < 4; count += 1) {
      leaving.push(await captureIdeaIn(await createProblem()))
      await readVillagePlan()
    }
    const single = await createProblem()
    await captureIdeaIn(single)
    await readVillagePlan()
    const spread = await createProblem()
    await captureIdeasIn(spread, 17)
    const before = await readVillagePlan()

    for (const idea of leaving) await deleteIdeaOverHttp(app, cookies, idea)
    const after = await readVillagePlan()

    expect(findCellsOf(before, spread)).toEqual(['2,2', '1,2'])
    expect(findCellsOf(after, spread)).toEqual(['1,0', '0,0'])
    expect(findCellsOf(after, single)).toEqual(['1,1'])
    const findSpread = ({buildings}: VillagePlan) =>
      buildings
        .filter(({homeProblemId}) => homeProblemId === spread.id)
        .map(({position}) => position)
    expect(findSpread(after)).toEqual(
      findSpread(before).map(({x, z}) => ({x: x - 18, z: z - 36}))
    )
  })

  it('closes a gap with a small Neighbourhood behind a large one first', async () => {
    const leaving: Idea[] = []
    for (let count = 0; count < 2; count += 1) {
      leaving.push(await captureIdeaIn(await createProblem()))
      await readVillagePlan()
    }
    const large = await createProblem()
    await captureIdeasIn(large, 17)
    await readVillagePlan()
    const small = await createProblem()
    await captureIdeaIn(small)
    const before = await readVillagePlan()

    for (const idea of leaving) await deleteIdeaOverHttp(app, cookies, idea)
    const after = await readVillagePlan()

    expect(findCellsOf(before, large)).toEqual(['1,1', '0,1'])
    expect(findCellsOf(before, small)).toEqual(['-1,1'])
    expect(findCellsOf(after, large)).toEqual(['1,1', '0,1'])
    expect(findCellsOf(after, small)).toEqual(['0,0'])
  })

  it('leaves a gap open that no Neighbourhood further out fits into', async () => {
    const leaving = await captureIdeaIn(await createProblem())
    await readVillagePlan()
    const spread = await createProblem()
    await captureIdeasIn(spread, 33)
    const before = await readVillagePlan()

    await deleteIdeaOverHttp(app, cookies, leaving)
    const after = await readVillagePlan()
    const newcomers = [await createProblem(), await createProblem()]
    for (const newcomer of newcomers) await captureIdeaIn(newcomer)
    const filled = await readVillagePlan()

    expect(findCellsOf(before, spread)).toEqual(['1,0', '1,1', '0,1'])
    expect(findCellsOf(after, spread)).toEqual(['1,0', '1,1', '0,1'])
    expect(newcomers.map((newcomer) => findCellsOf(filled, newcomer))).toEqual([
      ['0,0'],
      ['-1,1']
    ])
  })

  it('connects the Neighbourhoods and the Brickyard with paths', async () => {
    const problems = await Promise.all([
      createProblem(),
      createProblem(),
      createProblem()
    ])
    for (const problem of problems) await captureIdeaIn(problem)
    await captureIdea()

    const plan = await readVillagePlan()

    expect(plan.neighbourhoods).toHaveLength(3)
    const [first, ...others] = plan.neighbourhoods
    const reachable = findPathEnds(plan, first?.position ?? {x: 0, z: 0})
    for (const {position} of others) expect(reachable).toContainEqual(position)
    const villageFront = Math.min(
      ...plan.neighbourhoods.map(({position}) => position.z)
    )
    expect(reachable.some(({z}) => z < villageFront)).toBe(true)
  })

  it('lays no paths in a Village without Neighbourhoods', async () => {
    await captureIdea()

    expect((await readVillagePlan()).paths).toEqual([])
  })

  const IMPROVEMENTS: {
    stage: LifecycleStage
    roadStage: RoadStage
    stageBefore: LifecycleStage
    roadStageBefore: RoadStage
  }[] = [
    {
      stage: 'explored',
      roadStage: 'gravel',
      stageBefore: 'spark',
      roadStageBefore: 'dirt'
    },
    {
      stage: 'shaped',
      roadStage: 'small-road',
      stageBefore: 'explored',
      roadStageBefore: 'gravel'
    },
    {
      stage: 'ready',
      roadStage: 'decorated-road',
      stageBefore: 'shaped',
      roadStageBefore: 'small-road'
    },
    {
      stage: 'graduated',
      roadStage: 'busy-road',
      stageBefore: 'ready',
      roadStageBefore: 'decorated-road'
    }
  ]

  it.each(IMPROVEMENTS)(
    'improves the paths from $roadStageBefore to $roadStage at the fifth $stage Idea',
    async ({stage, roadStage, stageBefore, roadStageBefore}) => {
      await captureIdeasAt(stage, 4)
      await captureIdeasAt(stageBefore, 1)
      const roadStageBeforeFifth = await readRoadStage()

      await captureIdeasAt(stage, 1)

      expect(roadStageBeforeFifth).toBe(roadStageBefore)
      expect(await readRoadStage()).toBe(roadStage)
    }
  )

  it('counts Ideas past a stage towards its road', async () => {
    for (const stage of ['shaped', 'ready', 'graduated'] as const) {
      await captureIdeasAt(stage, 1)
    }
    await captureIdeasAt('explored', 2)

    expect(await readRoadStage()).toBe('gravel')
  })

  it('lets the paths go back when an Idea moves back, is Shelved or is deleted', async () => {
    const [kettle, teapot, mug] = await captureIdeasAt('explored', 5)
    if (!kettle || !teapot || !mug) throw new Error('Too few Ideas')
    const readAfterReplacing = async (): Promise<RoadStage[]> => {
      const loweredRoadStage = await readRoadStage()
      await captureIdeasAt('explored', 1)
      return [loweredRoadStage, await readRoadStage()]
    }

    await moveStageOverHttp(app, cookies, kettle, 'spark')
    const afterMoveBack = await readAfterReplacing()
    await shelveIdeaOverHttp(app, cookies, teapot)
    const afterShelving = await readAfterReplacing()
    await deleteIdeaOverHttp(app, cookies, mug)
    const afterDelete = await readAfterReplacing()

    expect(afterMoveBack).toEqual(['dirt', 'gravel'])
    expect(afterShelving).toEqual(['dirt', 'gravel'])
    expect(afterDelete).toEqual(['dirt', 'gravel'])
  })

  it('leaves Other Ideas and the originals of a Merge out of the count for the paths', async () => {
    const [kettle, teapot] = await captureIdeasAt('explored', 5)
    if (!kettle || !teapot) throw new Error('Too few Ideas')
    await captureIdeaOverHttp(
      app,
      cookies,
      KETTLE_STATEMENT,
      undefined,
      'other'
    )
    const beforeMerge = await readRoadStage()

    const merge = await mergeIdeasOverHttp(app, cookies, [kettle, teapot])
    const afterMerge = await readRoadStage()
    await captureIdeasAt('explored', 1)

    expect(beforeMerge).toBe('gravel')
    expect(merge.statusCode).toBe(201)
    expect(afterMerge).toBe('dirt')
    expect(await readRoadStage()).toBe('dirt')
  })

  it('frees the place of a deleted Problem', async () => {
    const problem = await createProblem()
    const kettle = await captureIdeaIn(problem)
    const before = await readNeighbourhoodOf(problem)
    await unlinkProblem(kettle, problem)
    await readVillagePlan()

    const response = await deleteProblemOverHttp(app, cookies, problem.id)
    const replacement = await createProblem()
    await captureIdeaIn(replacement)

    expect(before).toBeDefined()
    expect(response.statusCode).toBe(204)
    expect((await readNeighbourhoodOf(replacement))?.position).toEqual(
      before?.position
    )
  })

  it('leaves the originals of a Merge out and shows only the new Spark', async () => {
    const kettle = await captureIdea()
    const teapot = await captureIdea()
    const mug = await captureIdea()

    const merged = await sendIdeaWrite(
      mergeIdeasOverHttp(app, cookies, [kettle, teapot])
    )
    const {buildings} = await readVillagePlan()

    expect(buildings.map(({ideaId}) => ideaId)).toEqual([mug.id, merged.id])
    expect(buildings.find(({ideaId}) => ideaId === merged.id)?.form).toBe(
      'brick'
    )
  })

  it('leaves the originals of a Merge out after the new Idea is deleted', async () => {
    const kettle = await captureIdea()
    const teapot = await captureIdea()
    const merged = await sendIdeaWrite(
      mergeIdeasOverHttp(app, cookies, [kettle, teapot])
    )

    const response = await deleteIdeaOverHttp(app, cookies, merged)
    const {buildings} = await readVillagePlan()

    expect(response.statusCode).toBe(204)
    expect(buildings).toEqual([])
  })

  it('keeps the other Buildings in place on a Merge and gives the freed plots only to new arrivals', async () => {
    const kettle = await captureIdea()
    const teapot = await captureIdea()
    const mug = await captureIdea()
    const before = await readPositions()

    const merged = await sendIdeaWrite(
      mergeIdeasOverHttp(app, cookies, [kettle, teapot])
    )
    const afterMerge = await readPositions()
    const cup = await captureIdea()
    const after = await readPositions()

    expect(afterMerge.get(mug.id)).toEqual(before.get(mug.id))
    expect(afterMerge.get(merged.id)).toEqual(before.get(kettle.id))
    expect(after.get(cup.id)).toEqual(before.get(teapot.id))
    expect(after.get(mug.id)).toEqual(before.get(mug.id))
  })

  it('keeps every Neighbourhood in place when Ideas in one are merged, until the new Idea is deleted', async () => {
    const problem = await createProblem()
    const otherProblem = await createProblem()
    const kettle = await captureIdeaIn(problem)
    const teapot = await captureIdeaIn(problem)
    const mug = await captureIdeaIn(otherProblem)
    const before = await readVillagePlan()
    const positionsBefore = await readPositions()

    const merged = await sendIdeaWrite(
      mergeIdeasOverHttp(app, cookies, [kettle, teapot])
    )
    const afterMerge = await readVillagePlan()
    const positionsAfterMerge = await readPositions()
    await deleteIdeaOverHttp(app, cookies, merged)
    const afterDelete = await readVillagePlan()

    expect(afterMerge.neighbourhoods).toEqual(before.neighbourhoods)
    expect(positionsAfterMerge.get(mug.id)).toEqual(positionsBefore.get(mug.id))
    expect(
      afterMerge.buildings.find(({ideaId}) => ideaId === merged.id)
        ?.homeProblemId
    ).toBe(problem.id)
    expect(afterDelete.neighbourhoods.map(({problemId}) => problemId)).toEqual([
      otherProblem.id
    ])
    expect(findCellsOf(afterDelete, otherProblem)).toEqual(['0,0'])
    expect(afterDelete.buildings.map(({ideaId}) => ideaId)).toEqual([mug.id])
  })

  it('refuses a Village Plan without a session', async () => {
    const response = await requestVillagePlan({})

    expect(response.statusCode).toBe(401)
  })
})

// The cells a Problem's Buildings stand in, counted in Neighbourhoods from the
// centre, in the order its Ideas first stood in them.
function findCellsOf(
  {buildings}: VillagePlan,
  problem: Pick<Problem, 'id'>
): string[] {
  const cells = buildings
    .filter(({homeProblemId}) => homeProblemId === problem.id)
    .map(({position}) => formatCell(position))
  return [...new Set(cells)]
}

// In the order of their Plots.
function listIdeaIdsIn(
  {buildings}: VillagePlan,
  problem: Pick<Problem, 'id'>,
  cell: string
): string[] {
  return buildings
    .filter(
      ({homeProblemId, position}) =>
        homeProblemId === problem.id && formatCell(position) === cell
    )
    .sort((a, b) => a.position.z - b.position.z || a.position.x - b.position.x)
    .map(({ideaId}) => ideaId)
}

function formatCell({x, z}: VillagePosition): string {
  return `${String(Math.round(x / 18) + 0)},${String(Math.round(z / 18) + 0)}`
}

function countPlots({buildings}: VillagePlan): number {
  return new Set(
    buildings.map(({position: {x, z}}) => `${String(x)},${String(z)}`)
  ).size
}

function isSamePosition(a: VillagePosition, b: VillagePosition): boolean {
  return a.x === b.x && a.z === b.z
}

// Every end the paths reach from a start, walking along them.
function findPathEnds(
  plan: VillagePlan,
  start: VillagePosition
): VillagePosition[] {
  const reached = [start]
  // The loop also walks the ends it pushes while it runs.
  for (const current of reached) {
    for (const {from, to} of plan.paths) {
      for (const [here, there] of [
        [from, to],
        [to, from]
      ] as const) {
        if (
          isSamePosition(here, current) &&
          !reached.some((end) => isSamePosition(end, there))
        ) {
          reached.push(there)
        }
      }
    }
  }
  return reached
}
