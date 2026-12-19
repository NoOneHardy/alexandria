import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import BetterSqlite3 from 'better-sqlite3'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {openDatabase} from './open-database.ts'
import {migrateUpTo} from './testing/migrate-up-to.ts'

const MIGRATION_BEFORE_NEIGHBOURHOOD_CELLS = '0016_village_neighbourhoods'

let directory: string
let databasePath: string

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'alexandria-'))
  databasePath = join(directory, 'alexandria.db')
  migrateUpTo(databasePath, MIGRATION_BEFORE_NEIGHBOURHOOD_CELLS)
})

afterEach(() => {
  rmSync(directory, {recursive: true, force: true})
})

function insertNeighbourhoods(): void {
  const client = new BetterSqlite3(databasePath)
  try {
    client.exec(`
      INSERT INTO problems (id, title, statement, version) VALUES
        ('problem-tea', 'Cold tea', 'Tea goes cold', 1),
        ('problem-coffee', 'Cold coffee', 'Coffee goes cold', 1);
      INSERT INTO ideas (id, title, core_statement, idea_type, stage, version) VALUES
        ('idea-kettle', 'Kettle', 'A kettle that remembers', 'software', 'spark', 1);
      INSERT INTO village_neighbourhoods (problem_id, location) VALUES
        ('problem-tea', 0), ('problem-coffee', 3);
      INSERT INTO village_plots (idea_id, problem_id, slot) VALUES
        ('idea-kettle', 'problem-tea', 2);
    `)
  } finally {
    client.close()
  }
}

describe('the Neighbourhood cells migration', () => {
  it('keeps every Neighbourhood and plot in its place', () => {
    insertNeighbourhoods()

    const db = openDatabase(databasePath)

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

    const db = openDatabase(databasePath)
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

    const db = openDatabase(databasePath)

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
    const db = openDatabase(databasePath)

    expect(
      db.$client.prepare('SELECT * FROM village_neighbourhood_cells').all()
    ).toEqual([])
    db.$client.close()
  })
})
