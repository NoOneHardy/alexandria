import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import {
  type VillagePlan,
  villagePlanSchema
} from '@alexandria/common/village-plan-schema'
import BetterSqlite3 from 'better-sqlite3'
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

let directory: string
let databasePath: string
let app: FastifyInstance
let cookies: Record<string, string>

beforeEach(async () => {
  directory = mkdtempSync(join(tmpdir(), 'alexandria-'))
  databasePath = join(directory, 'alexandria.db')
  app = buildTestApp({DATABASE_PATH: databasePath})
  cookies = readSessionCookie(
    await logInThroughFake(app, {id: '1', name: 'Ada Lovelace'})
  )
})

afterEach(async () => {
  await app.close()
  rmSync(directory, {recursive: true, force: true})
})

// Stands in for rows written before Problem and link times were recorded.
function forgetTime(statement: string, id: string): void {
  const client = new BetterSqlite3(databasePath)
  try {
    client.prepare(statement).run(id)
  } finally {
    client.close()
  }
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

async function readVillagePlan(): Promise<VillagePlan> {
  const response = await app.inject({
    method: 'GET',
    url: '/api/village',
    cookies
  })
  return villagePlanSchema.parse(response.json())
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

    const {buildings} = await readVillagePlan()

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

    const {neighbourhoods} = await readVillagePlan()

    expect(neighbourhoods.map(({problemId}) => problemId)).toEqual([
      undatedToo.id,
      undated.id,
      dated.id
    ])
  })
})
