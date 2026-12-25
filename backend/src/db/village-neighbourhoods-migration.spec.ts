import {describe, expect, it} from 'vitest'
import {openDatabase} from './open-database.ts'
import {migrateDatabaseFileInHooks} from './testing/migrate-database-file-in-hooks.ts'

const MIGRATION_BEFORE_VILLAGE_NEIGHBOURHOODS = '0015_village_plots'

const databaseFile = migrateDatabaseFileInHooks(
  MIGRATION_BEFORE_VILLAGE_NEIGHBOURHOODS
)

function insertPlots(): void {
  databaseFile.query(`INSERT INTO ideas (id, title, core_statement, idea_type, stage, version) VALUES
      ('idea-kettle', 'Kettle', 'A kettle that remembers', 'software', 'spark', 1),
      ('idea-teapot', 'Teapot', 'A teapot that keeps tea warm', 'software', 'spark', 1)`)
  databaseFile.query(
    "INSERT INTO village_plots (idea_id, slot) VALUES ('idea-kettle', 0), ('idea-teapot', 3)"
  )
}

describe('the Village Neighbourhoods migration', () => {
  it('keeps every plot in the Brickyard on its slot', () => {
    insertPlots()

    const db = openDatabase(databaseFile.databasePath)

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

    const db = openDatabase(databaseFile.databasePath)
    db.$client.prepare("DELETE FROM ideas WHERE id = 'idea-kettle'").run()

    expect(
      db.$client.prepare('SELECT idea_id FROM village_plots').all()
    ).toEqual([{idea_id: 'idea-teapot'}])
    db.$client.close()
  })

  it('refuses a second plot on a Brickyard slot', () => {
    insertPlots()

    const db = openDatabase(databaseFile.databasePath)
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
    const db = openDatabase(databaseFile.databasePath)

    expect(db.$client.prepare('SELECT * FROM village_plots').all()).toEqual([])
    db.$client.close()
  })
})
