import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {captureIdeaOverHttp} from '../ideas/testing/capture-idea-over-http.ts'
import {KETTLE_STATEMENT} from '../ideas/testing/kettle-statement.ts'
import {linkProblemOverHttp} from '../ideas/testing/link-problem-over-http.ts'
import {createProblemOverHttp} from '../problems/testing/create-problem-over-http.ts'
import {KETTLE_PROBLEM} from '../problems/testing/kettle-problem.ts'
import {makeDatabaseFile} from '../shared/testing/make-database-file.ts'
import {queryDatabaseFile} from '../shared/testing/query-database-file.ts'
import {readVillagePlanOverHttp} from './testing/read-village-plan-over-http.ts'

let databaseFile: ReturnType<typeof makeDatabaseFile>
let app: FastifyInstance
let cookies: Record<string, string>

beforeEach(async () => {
  databaseFile = makeDatabaseFile()
  app = buildTestApp({DATABASE_PATH: databaseFile.databasePath})
  cookies = readSessionCookie(
    await logInThroughFake(app, {id: '1', name: 'Ada Lovelace'})
  )
})

afterEach(async () => {
  await app.close()
  databaseFile.remove()
})

async function captureIdeasIn(
  problem: Problem,
  count: number
): Promise<Idea[]> {
  const ideas: Idea[] = []
  for (let captured = 0; captured < count; captured += 1) {
    ideas.push(
      await linkProblem(
        await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT),
        problem
      )
    )
  }
  return ideas
}

function storeCells(problem: Problem, locations: number[]): void {
  for (const [cellNumber, location] of locations.entries()) {
    queryDatabaseFile(
      databaseFile.databasePath,
      'INSERT INTO village_neighbourhood_cells (problem_id, cell_number, location) VALUES (?, ?, ?)',
      problem.id,
      cellNumber,
      location
    )
  }
}

function storePlot(
  idea: Idea | undefined,
  problem: Problem,
  slot: number
): void {
  queryDatabaseFile(
    databaseFile.databasePath,
    'INSERT INTO village_plots (idea_id, problem_id, slot) VALUES (?, ?, ?)',
    idea?.id ?? '',
    problem.id,
    slot
  )
}

// Stands in for rows written before Problem and link times were recorded.
function forgetTime(statement: string, id: string): void {
  queryDatabaseFile(databaseFile.databasePath, statement, id)
}

function createProblem(title: string): Promise<Problem> {
  return createProblemOverHttp(app, cookies, KETTLE_PROBLEM, title)
}

async function linkProblem(
  idea: Pick<Idea, 'id' | 'version'>,
  problem: Pick<Problem, 'id'>
): Promise<Idea> {
  return ideaSchema.parse(
    (await linkProblemOverHttp(app, cookies, idea, problem.id)).json()
  )
}

describe('a Village whose Problems and links have no recorded time', () => {
  it('homes an Idea in a Problem linked before times were recorded', async () => {
    const dated = await createProblem('Cold tea')
    const undated = await createProblem('Loud kitchens')
    let kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    kettle = await linkProblem(kettle, dated)
    await linkProblem(kettle, undated)
    forgetTime(
      'UPDATE idea_problems SET linked_at = NULL WHERE problem_id = ?',
      undated.id
    )

    const {buildings} = await readVillagePlanOverHttp(app, cookies)

    expect(buildings).toEqual([
      expect.objectContaining({ideaId: kettle.id, homeProblemId: undated.id})
    ])
  })

  it('places the Neighbourhood of a Problem created before times were recorded first', async () => {
    const dated = await createProblem('Cold tea')
    const undated = await createProblem('Loud kitchens')
    const undatedToo = await createProblem('Kettles scale up')
    for (const problem of [dated, undated, undatedToo]) {
      await linkProblem(
        await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT),
        problem
      )
    }
    for (const {id} of [undated, undatedToo]) {
      forgetTime('UPDATE problems SET created_at = NULL WHERE id = ?', id)
    }

    const {neighbourhoods} = await readVillagePlanOverHttp(app, cookies)

    expect(neighbourhoods.map(({problemId}) => problemId)).toEqual([
      undatedToo.id,
      undated.id,
      dated.id
    ])
  })
})

describe('an Idea stored on another server', () => {
  it('has the variation seed its ID gives it everywhere', async () => {
    queryDatabaseFile(
      databaseFile.databasePath,
      "INSERT INTO ideas (id, title, core_statement, idea_type, stage, version) VALUES ('kettle-idea', 'Kettle', ?, 'software', 'spark', 1)",
      KETTLE_STATEMENT
    )

    const {buildings} = await readVillagePlanOverHttp(app, cookies)

    // The first 32 bits of the ID's SHA-256, as sha256sum prints them.
    expect(buildings).toEqual([
      expect.objectContaining({
        ideaId: 'kettle-idea',
        variationSeed: 0x27a7be6a
      })
    ])
  })
})

describe('a Village stored with places and cells it does not need', () => {
  it('becomes compact when it is next shown', async () => {
    const emptied = await createProblem('Cold tea')
    const scattered = await createProblem('Loud kitchens')
    const [kettle, teapot] = await captureIdeasIn(scattered, 2)
    storeCells(emptied, [0])
    storeCells(scattered, [5, 14])
    storePlot(kettle, scattered, 17)
    storePlot(teapot, scattered, 3)

    const plan = await readVillagePlanOverHttp(app, cookies)

    expect(plan.neighbourhoods).toEqual([
      expect.objectContaining({
        problemId: scattered.id,
        position: {x: 0, z: 0}
      })
    ])
    expect(plan.buildings.map(({position}) => position)).toEqual([
      {x: -4.5, z: -4.5},
      {x: 4.5, z: -4.5}
    ])
    expect(await readVillagePlanOverHttp(app, cookies)).toEqual(plan)
  })

  it('brings a Building past the last cell back into it', async () => {
    const problem = await createProblem('Cold tea')
    const [kettle, teapot] = await captureIdeasIn(problem, 2)
    storeCells(problem, [0])
    storePlot(kettle, problem, 20)
    storePlot(teapot, problem, 0)

    const {buildings} = await readVillagePlanOverHttp(app, cookies)

    expect(buildings.map(({position}) => position)).toEqual([
      {x: -1.5, z: -4.5},
      {x: -4.5, z: -4.5}
    ])
  })
})

describe('a Neighbourhood with an emptied cell that the others surround', () => {
  it('gives up another cell, so that it wraps no ground', async () => {
    const problem = await createProblem('Cold tea')
    const ideas = await captureIdeasIn(problem, 6 * 16 + 1)
    // The empty one, at location 3, comes last. The one before it holds a
    // single Building.
    storeCells(problem, [0, 1, 2, 10, 5, 4, 11, 3])

    const {buildings} = await readVillagePlanOverHttp(app, cookies)

    expect(
      buildings.find(({ideaId}) => ideaId === ideas.at(-1)?.id)?.position
    ).toEqual({x: -4.5, z: 13.5})
  }, 20_000)
})

describe('a Village without free ground beside a crowded Neighbourhood', () => {
  it('takes the cell of a larger neighbour if that of the smallest would wrap ground', async () => {
    const crowded = await createProblem('Cold tea')
    await captureIdeasIn(crowded, 7 * 16 + 1)
    // All around the location 3, except for the location 10.
    storeCells(crowded, [0, 1, 2, 4, 5, 9, 11])
    const smallest = await createProblem('Loud kitchens')
    await captureIdeasIn(smallest, 1)
    storeCells(smallest, [10])
    const largerLocations = [3, 6, 7, 8, 12, 13, 14, 20, 22]
    for (const location of largerLocations) {
      const larger = await createProblem(`Kettles scale up ${String(location)}`)
      await captureIdeasIn(larger, 2)
      storeCells(larger, [location])
    }

    const {buildings} = await readVillagePlanOverHttp(app, cookies)

    const findPositions = (problem: Problem) =>
      buildings
        .filter(({homeProblemId}) => homeProblemId === problem.id)
        .map(({position}) => position)
    expect(findPositions(smallest)).toEqual([{x: -4.5, z: 31.5}])
    expect(findPositions(crowded).at(-1)).toEqual({x: -4.5, z: 13.5})
  }, 20_000)
})
