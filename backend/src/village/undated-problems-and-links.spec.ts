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
