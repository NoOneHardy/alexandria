import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import BetterSqlite3 from 'better-sqlite3'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {openDatabase} from './open-database.ts'
import {migrateUpTo} from './testing/migrate-up-to.ts'

const MIGRATION_BEFORE_VILLAGE_NEIGHBOURHOODS = '0015_village_plots'

let directory: string
let databasePath: string

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'alexandria-'))
  databasePath = join(directory, 'alexandria.db')
  migrateUpTo(databasePath, MIGRATION_BEFORE_VILLAGE_NEIGHBOURHOODS)
})

afterEach(() => {
  rmSync(directory, {recursive: true, force: true})
})

function insertPlots(): void {
  const client = new BetterSqlite3(databasePath)
  try {
    client.exec(`
      INSERT INTO ideas (id, title, core_statement, idea_type, stage, version) VALUES
        ('idea-kettle', 'Kettle', 'A kettle that remembers', 'software', 'spark', 1),
        ('idea-teapot', 'Teapot', 'A teapot that keeps tea warm', 'software', 'spark', 1);
      INSERT INTO village_plots (idea_id, slot) VALUES ('idea-kettle', 0), ('idea-teapot', 3);
    `)
  } finally {
    client.close()
  }
}

describe('the Village Neighbourhoods migration', () => {
  it('keeps every plot in the Brickyard on its slot', () => {
    insertPlots()

    const db = openDatabase(databasePath)

    expect(
      db.$client
        .prepare(
          'SELECT idea_id, problem_id, slot FROM village_plots ORDER BY slot'
        )
        .all()
    ).toEqual([
      {idea_id: 'idea-kettle', problem_id: null, slot: 0},
      {idea_id: 'idea-teapot', problem_id: null, slot: 3}
    ])
    db.$client.close()
  })

  it('still frees a plot when its Idea is deleted', () => {
    insertPlots()

    const db = openDatabase(databasePath)
    db.$client.prepare("DELETE FROM ideas WHERE id = 'idea-kettle'").run()

    expect(
      db.$client.prepare('SELECT idea_id FROM village_plots').all()
    ).toEqual([{idea_id: 'idea-teapot'}])
    db.$client.close()
  })

  it('refuses a second plot on a Brickyard slot', () => {
    insertPlots()

    const db = openDatabase(databasePath)
    db.$client
      .prepare(
        "INSERT INTO ideas (id, title, core_statement, idea_type, stage, version) VALUES ('idea-mug', 'Mug', 'A mug', 'software', 'spark', 1)"
      )
      .run()

    expect(() =>
      db.$client
        .prepare(
          "INSERT INTO village_plots (idea_id, slot) VALUES ('idea-mug', 3)"
        )
        .run()
    ).toThrow(/UNIQUE/)
    db.$client.close()
  })

  it('migrates an empty database', () => {
    const db = openDatabase(databasePath)

    expect(db.$client.prepare('SELECT * FROM village_plots').all()).toEqual([])
    db.$client.close()
  })
})
