import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import BetterSqlite3 from 'better-sqlite3'
import type {FastifyInstance} from 'fastify'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import '../shared/testing/use-real-timers-after-each.ts'
import {createProblemOverHttp} from './testing/create-problem-over-http.ts'
import {KETTLE_PROBLEM} from './testing/kettle-problem.ts'

const CREATED_AT = Date.parse('2026-03-01T09:00:00Z')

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
