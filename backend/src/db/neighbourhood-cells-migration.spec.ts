import {describe, expect, it} from 'vitest'
import {openDatabase} from './open-database.ts'
import {migrateDatabaseFileInHooks} from './testing/migrate-database-file-in-hooks.ts'

const MIGRATION_BEFORE_NEIGHBOURHOOD_CELLS = '0016_village_neighbourhoods'

const databaseFile = migrateDatabaseFileInHooks(
  MIGRATION_BEFORE_NEIGHBOURHOOD_CELLS
)

function insertNeighbourhoods(): void {
  databaseFile.query(`INSERT INTO problems (id, title, statement, version) VALUES
      ('problem-tea', 'Cold tea', 'Tea goes cold', 1),
      ('problem-coffee', 'Cold coffee', 'Coffee goes cold', 1)`)
  databaseFile.query(`INSERT INTO ideas (id, title, core_statement, idea_type, stage, version) VALUES
      ('idea-kettle', 'Kettle', 'A kettle that remembers', 'software', 'spark', 1)`)
  databaseFile.query(`INSERT INTO village_neighbourhoods (problem_id, location) VALUES
      ('problem-tea', 0), ('problem-coffee', 3)`)
  databaseFile.query(`INSERT INTO village_plots (idea_id, problem_id, slot) VALUES
      ('idea-kettle', 'problem-tea', 2)`)
}

describe('the Neighbourhood cells migration', () => {
  it('keeps every Neighbourhood and plot in its place', () => {
    insertNeighbourhoods()

    const db = openDatabase(databaseFile.databasePath)

    expect(
      db.$client
        .prepare(
          'SELECT problem_id, cell_number, location FROM village_neighbourhood_cells ORDER BY location'
        )
        .all()
    ).toEqual([
      {problem_id: 'problem-tea', cell_number: 0, location: 0},
      {problem_id: 'problem-coffee', cell_number: 0, location: 3}
    ])
    expect(db.$client.prepare('SELECT * FROM village_plots').all()).toEqual([
      {idea_id: 'idea-kettle', problem_id: 'problem-tea', slot: 2}
    ])
    db.$client.close()
  })

  it('still frees a place when its Problem is deleted', () => {
    insertNeighbourhoods()

    const db = openDatabase(databaseFile.databasePath)
    db.$client.prepare("DELETE FROM problems WHERE id = 'problem-tea'").run()

    expect(
      db.$client
        .prepare('SELECT problem_id FROM village_neighbourhood_cells')
        .all()
    ).toEqual([{problem_id: 'problem-coffee'}])
    db.$client.close()
  })

  it('refuses a second Neighbourhood in a taken place', () => {
    insertNeighbourhoods()

    const db = openDatabase(databaseFile.databasePath)

    expect(() =>
      db.$client
        .prepare(
          "INSERT INTO village_neighbourhood_cells (problem_id, cell_number, location) VALUES ('problem-tea', 1, 3)"
        )
        .run()
    ).toThrow(/UNIQUE/)
    db.$client.close()
  })

  it('migrates an empty database', () => {
    const db = openDatabase(databaseFile.databasePath)

    expect(
      db.$client.prepare('SELECT * FROM village_neighbourhood_cells').all()
    ).toEqual([])
    db.$client.close()
  })
})
