import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {ideaSchema} from '@alexandria/common/idea-schema'
import BetterSqlite3 from 'better-sqlite3'
import type {FastifyInstance} from 'fastify'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {captureIdeaOverHttp} from '../ideas/testing/capture-idea-over-http.ts'
import {KETTLE_STATEMENT} from '../ideas/testing/kettle-statement.ts'
import {linkProblemOverHttp} from '../ideas/testing/link-problem-over-http.ts'
import {uniqueTitle} from '../ideas/testing/unique-title.ts'
import '../shared/testing/use-real-timers-after-each.ts'
import {createProblemOverHttp} from './testing/create-problem-over-http.ts'
import {KETTLE_PROBLEM} from './testing/kettle-problem.ts'

const CREATED_AT = Date.parse('2026-03-01T09:00:00Z')
const LINKED_AT = Date.parse('2026-03-02T09:00:00Z')
const RELINKED_AT = Date.parse('2026-03-03T09:00:00Z')

let directory: string
let databasePath: string
let app: FastifyInstance
let cookies: Record<string, string>

beforeEach(async () => {
  vi.useFakeTimers({toFake: ['Date']})
  vi.setSystemTime(CREATED_AT)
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

function readRows(query: string): unknown[] {
  const client = new BetterSqlite3(databasePath, {readonly: true})
  try {
    return client.prepare(query).all()
  } finally {
    client.close()
  }
}

describe('a Problem', () => {
  it('records when it was created', async () => {
    const problem = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)

    expect(readRows('SELECT id, created_at FROM problems')).toEqual([
      {id: problem.id, created_at: CREATED_AT}
    ])
  })
})

describe('a link between an Idea and a Problem', () => {
  it('records when an Idea captured with the Problem was linked', async () => {
    const problem = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    vi.setSystemTime(LINKED_AT)

    const response = await app.inject({
      method: 'POST',
      url: '/api/ideas',
      cookies,
      payload: {
        title: uniqueTitle(),
        coreStatement: KETTLE_STATEMENT,
        ideaType: 'software',
        problemIds: [problem.id]
      }
    })

    expect(response.statusCode).toBe(201)
    expect(readRows('SELECT problem_id, linked_at FROM idea_problems')).toEqual(
      [{problem_id: problem.id, linked_at: LINKED_AT}]
    )
  })

  it('records when an Idea was linked to the Problem', async () => {
    const problem = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    vi.setSystemTime(LINKED_AT)

    const response = await linkProblemOverHttp(app, cookies, kettle, problem.id)

    expect(response.statusCode).toBe(200)
    expect(readRows('SELECT idea_id, linked_at FROM idea_problems')).toEqual([
      {idea_id: kettle.id, linked_at: LINKED_AT}
    ])
  })

  it('keeps the first time when the Idea is linked again', async () => {
    const problem = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    vi.setSystemTime(LINKED_AT)
    const linked = ideaSchema.parse(
      (await linkProblemOverHttp(app, cookies, kettle, problem.id)).json()
    )
    vi.setSystemTime(RELINKED_AT)

    await linkProblemOverHttp(app, cookies, linked, problem.id)

    expect(readRows('SELECT linked_at FROM idea_problems')).toEqual([
      {linked_at: LINKED_AT}
    ])
  })

  it('records the new time when the Idea is unlinked and linked again', async () => {
    const problem = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    vi.setSystemTime(LINKED_AT)
    const linked = ideaSchema.parse(
      (await linkProblemOverHttp(app, cookies, kettle, problem.id)).json()
    )
    const unlinked = ideaSchema.parse(
      (
        await app.inject({
          method: 'DELETE',
          url: `/api/ideas/${kettle.id}/problems/${problem.id}`,
          cookies,
          query: {version: String(linked.version)}
        })
      ).json()
    )
    vi.setSystemTime(RELINKED_AT)

    const response = await linkProblemOverHttp(
      app,
      cookies,
      unlinked,
      problem.id
    )

    expect(response.statusCode).toBe(200)
    expect(readRows('SELECT linked_at FROM idea_problems')).toEqual([
      {linked_at: RELINKED_AT}
    ])
  })
})
