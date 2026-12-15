import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import BetterSqlite3 from 'better-sqlite3'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {openDatabase} from './open-database.ts'
import {migrateUpTo} from './testing/migrate-up-to.ts'

const MIGRATION_BEFORE_TITLES = '0012_contribution_authors_and_times'

// Inserted out of id order, so the Titles follow insertion, not the ids.
const PROBLEMS_BEFORE = [
  {id: 'problem-c', statement: 'Jars run empty without warning', version: 3},
  {
    id: 'problem-a',
    statement: 'Tea goes cold before anyone drinks it',
    version: 1
  },
  {id: 'problem-b', statement: 'Kitchens get loud at tea time', version: 7}
]

let directory: string
let databasePath: string

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'alexandria-'))
  databasePath = join(directory, 'alexandria.db')
  migrateUpTo(databasePath, MIGRATION_BEFORE_TITLES)
})

afterEach(() => {
  rmSync(directory, {recursive: true, force: true})
})

function insertProblemsLinkedToIdeas(): void {
  const client = new BetterSqlite3(databasePath)
  try {
    const insertProblem = client.prepare(
      'INSERT INTO problems (id, statement, version) VALUES (@id, @statement, @version)'
    )
    for (const problem of PROBLEMS_BEFORE) insertProblem.run(problem)
    client
      .prepare(
        "INSERT INTO ideas (id, title, core_statement, idea_type, version) VALUES ('idea-1', 'Smart kettle', 'A kettle that keeps tea warm', 'software', 2)"
      )
      .run()
    const link = client.prepare(
      "INSERT INTO idea_problems (idea_id, problem_id) VALUES ('idea-1', ?)"
    )
    link.run('problem-a')
    link.run('problem-b')
  } finally {
    client.close()
  }
}

function readLinks(): unknown[] {
  const client = new BetterSqlite3(databasePath, {readonly: true})
  try {
    return client
      .prepare('SELECT idea_id, problem_id FROM idea_problems ORDER BY rowid')
      .all()
  } finally {
    client.close()
  }
}

describe('the Problem Titles migration', () => {
  it('names existing Problems Title 0, Title 1, … in the order they were created', () => {
    insertProblemsLinkedToIdeas()

    const db = openDatabase(databasePath)

    expect(
      db.$client.prepare('SELECT id, title FROM problems ORDER BY rowid').all()
    ).toEqual([
      {id: 'problem-c', title: 'Title 0'},
      {id: 'problem-a', title: 'Title 1'},
      {id: 'problem-b', title: 'Title 2'}
    ])
    db.$client.close()
  })

  it('keeps every other column of every Problem, in the same order', () => {
    insertProblemsLinkedToIdeas()

    const db = openDatabase(databasePath)

    expect(
      db.$client
        .prepare('SELECT id, statement, version FROM problems ORDER BY rowid')
        .all()
    ).toEqual(PROBLEMS_BEFORE)
    db.$client.close()
  })

  it('keeps the links between Ideas and Problems', () => {
    insertProblemsLinkedToIdeas()
    const before = readLinks()

    openDatabase(databasePath).$client.close()

    expect(readLinks()).toEqual(before)
  })

  it('leaves the Title required, with no default', () => {
    const db = openDatabase(databasePath)

    expect(
      db.$client
        .prepare(
          "SELECT \"notnull\", dflt_value FROM pragma_table_info('problems') WHERE name = 'title'"
        )
        .get()
    ).toEqual({notnull: 1, dflt_value: null})
    db.$client.close()
  })

  it('refuses a Title that differs from a backfilled one only by case', () => {
    insertProblemsLinkedToIdeas()

    const db = openDatabase(databasePath)

    expect(() =>
      db.$client
        .prepare(
          "INSERT INTO problems (id, title, statement, version) VALUES ('problem-d', 'title 0', 'Another', 1)"
        )
        .run()
    ).toThrow(/UNIQUE constraint failed/)
    db.$client.close()
  })

  it('migrates a database without Problems', () => {
    const db = openDatabase(databasePath)

    expect(db.$client.prepare('SELECT * FROM problems').all()).toEqual([])
    db.$client.close()
  })
})
