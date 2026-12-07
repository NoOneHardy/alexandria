import {mkdtempSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from './testing/build-test-app.ts'

describe('buildApp', () => {
  let directory: string

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'alexandria-'))
  })

  afterEach(() => {
    rmSync(directory, {recursive: true, force: true})
  })

  it('migrates an empty database and starts again on it after a restart', async () => {
    const databasePath = join(directory, 'alexandria.db')

    for (let start = 0; start < 2; start++) {
      const app = buildTestApp({DATABASE_PATH: databasePath})
      const response = await app.inject({method: 'GET', url: '/api/health'})
      expect(response.statusCode).toBe(200)
      await app.close()
    }
  })

  it('refuses to start with a readable error when the migrations fail', () => {
    const databasePath = join(directory, 'alexandria.db')
    writeFileSync(databasePath, 'this is not a SQLite database')

    expect(() => buildTestApp({DATABASE_PATH: databasePath})).toThrow(
      /Could not apply database migrations to .*alexandria\.db: file is not a database/
    )
  })
})
