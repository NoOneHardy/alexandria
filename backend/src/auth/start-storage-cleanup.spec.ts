import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import BetterSqlite3 from 'better-sqlite3'
import type {FastifyInstance} from 'fastify'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {createAuthorizationRequest} from './authorization-server/testing/create-authorization-request.ts'
import {registerClient} from './authorization-server/testing/register-client.ts'
import type {RegisteredClient} from './authorization-server/testing/registered-client.ts'
import {logInThroughFake} from './testing/log-in-through-fake.ts'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

interface LogLine {
  msg?: string
  [field: string]: unknown
}

function captureLogs() {
  const lines: LogLine[] = []
  return {
    lines,
    stream: {
      write(line: string) {
        lines.push(JSON.parse(line) as LogLine)
      }
    },
    cleanups: () =>
      lines.filter(
        ({msg}) => msg === 'Deleted expired and abandoned rows from storage'
      )
  }
}

describe('cleaning up storage', () => {
  let app: FastifyInstance

  afterEach(async () => {
    await app.close()
    vi.useRealTimers()
  })

  it('deletes expired web sessions and login states hourly', async () => {
    vi.useFakeTimers({toFake: ['Date', 'setInterval', 'clearInterval']})
    const logs = captureLogs()
    app = buildTestApp({LOG_LEVEL: 'info'}, {logStream: logs.stream})
    await logInThroughFake(app, {id: '1'})
    await app.inject({method: 'GET', url: '/api/auth/login'})

    vi.advanceTimersByTime(HOUR)
    const afterAnHour = [...logs.cleanups()]
    vi.advanceTimersByTime(30 * DAY)

    expect(afterAnHour).toEqual([
      expect.objectContaining({loginStates: 1, webSessions: 0})
    ])
    expect(logs.cleanups()).toEqual([
      ...afterAnHour,
      expect.objectContaining({loginStates: 0, webSessions: 1})
    ])
  })

  it('deletes expired authorization server rows hourly', async () => {
    vi.useFakeTimers({toFake: ['Date', 'setInterval', 'clearInterval']})
    const logs = captureLogs()
    app = buildTestApp({LOG_LEVEL: 'info'}, {logStream: logs.stream})
    const client = (
      await registerClient(app, {redirect_uris: ['http://localhost/callback']})
    ).json<RegisteredClient>()
    const started = await app.inject({
      method: 'GET',
      url: createAuthorizationRequest(client).url
    })
    expect(started.statusCode).toBe(303)

    vi.advanceTimersByTime(HOUR)

    expect(logs.cleanups()).toEqual([
      expect.objectContaining({oidcModels: 1, abandonedClients: 0})
    ])
  })

  describe('at startup', () => {
    let directory: string

    beforeEach(() => {
      directory = mkdtempSync(join(tmpdir(), 'alexandria-'))
    })

    afterEach(() => {
      rmSync(directory, {recursive: true, force: true})
    })

    it('deletes rows that expired while the server was down', async () => {
      vi.useFakeTimers({toFake: ['Date']})
      const databasePath = join(directory, 'alexandria.db')
      const before = buildTestApp({DATABASE_PATH: databasePath})
      await logInThroughFake(before, {id: '1'})
      await before.close()

      vi.advanceTimersByTime(31 * DAY)
      const logs = captureLogs()
      app = buildTestApp(
        {DATABASE_PATH: databasePath, LOG_LEVEL: 'info'},
        {logStream: logs.stream}
      )

      expect(logs.cleanups()).toEqual([
        expect.objectContaining({webSessions: 1, loginStates: 0})
      ])
    })

    it('logs a failed cleanup and still starts', async () => {
      const databasePath = join(directory, 'alexandria.db')
      await buildTestApp({DATABASE_PATH: databasePath}).close()
      const corrupted = new BetterSqlite3(databasePath)
      corrupted
        .prepare(
          "INSERT INTO oidc_models (model, id, payload) VALUES ('Client', 'broken', 'not json')"
        )
        .run()
      corrupted.close()

      const logs = captureLogs()
      app = buildTestApp(
        {DATABASE_PATH: databasePath, LOG_LEVEL: 'info'},
        {logStream: logs.stream}
      )
      const metadata = await app.inject({
        method: 'GET',
        url: '/.well-known/oauth-authorization-server'
      })

      expect(logs.lines).toContainEqual(
        expect.objectContaining({
          msg: 'Could not delete expired and abandoned rows from storage'
        })
      )
      expect(metadata.statusCode).toBe(200)
    })
  })
})
