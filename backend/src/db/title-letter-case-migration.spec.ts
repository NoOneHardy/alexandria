import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {makeDatabaseFile} from '../shared/testing/make-database-file.ts'
import {queryDatabaseFile} from '../shared/testing/query-database-file.ts'
import {openDatabase} from './open-database.ts'
import {migrateUpTo} from './testing/migrate-up-to.ts'

const MIGRATION_BEFORE_LETTER_CASE = '0024_building_model_hashes'
const LONGEST_TITLE_END = 'x'.repeat(59)

const INSERT_TITLED_ROW = {
  ideas:
    "INSERT INTO ideas (id, title, core_statement, idea_type, version) VALUES (?, ?, 'A thought', 'other', 3)",
  problems:
    "INSERT INTO problems (id, title, statement, version) VALUES (?, ?, 'A need', 3)"
}
type TitledTable = keyof typeof INSERT_TITLED_ROW

let databaseFile: ReturnType<typeof makeDatabaseFile>

beforeEach(() => {
  databaseFile = makeDatabaseFile()
  migrateUpTo(databaseFile.databasePath, MIGRATION_BEFORE_LETTER_CASE)
})

afterEach(() => {
  databaseFile.remove()
})

function query(statement: string, ...parameters: unknown[]): unknown[] {
  return queryDatabaseFile(databaseFile.databasePath, statement, ...parameters)
}

function applyMigration(): void {
  openDatabase(databaseFile.databasePath).$client.close()
}

// The ids run against the order of insertion, which decides who keeps a Title.
function insertTitles(table: TitledTable, titles: string[]): void {
  titles.forEach((title, index) => {
    query(
      INSERT_TITLED_ROW[table],
      `id-${String(titles.length - index)}`,
      title
    )
  })
}

function readTitles(table: TitledTable): string[] {
  const rows = query(`SELECT title FROM ${table} ORDER BY rowid`)
  return (rows as {title: string}[]).map(({title}) => title)
}

describe.each(['ideas', 'problems'] as const)(
  'the Title letter case migration of %s',
  (table) => {
    it('numbers every later Title that is now the same as an earlier one', () => {
      insertTitles(table, ['Äpfel Öl', 'Kettle', 'äpfel Öl', 'äpfel öl'])

      applyMigration()

      expect(readTitles(table)).toEqual([
        'Äpfel Öl',
        'Kettle',
        'äpfel Öl (2)',
        'äpfel öl (3)'
      ])
    })

    it('skips a number that another Title already has', () => {
      insertTitles(table, ['Äpfel Öl', 'ÄPFEL ÖL (2)', 'äpfel Öl', 'äpfel öl'])

      applyMigration()

      expect(readTitles(table)).toEqual([
        'Äpfel Öl',
        'ÄPFEL ÖL (2)',
        'äpfel Öl (3)',
        'äpfel öl (4)'
      ])
    })

    it('numbers a later Title whose umlaut is typed as two characters', () => {
      insertTitles(table, ['Äpfel', 'A\u0308pfel'])

      applyMigration()

      expect(readTitles(table)).toEqual(['Äpfel', 'A\u0308pfel (2)'])
    })

    it('leaves one space before the number of a Title shortened after a word', () => {
      const words = `${'x'.repeat(52)} kettle`
      insertTitles(table, [`Ä${words}`, `ä${words}`])

      applyMigration()

      expect(readTitles(table)).toEqual([`Ä${words}`, `ä${'x'.repeat(52)} (2)`])
    })

    it('shortens a long Title to make room for its number, and keeps those distinct', () => {
      insertTitles(table, [
        `Ä${LONGEST_TITLE_END}`,
        `ä${LONGEST_TITLE_END}`,
        `Ä${LONGEST_TITLE_END.slice(1)}y`,
        `ä${LONGEST_TITLE_END.slice(1)}y`
      ])

      applyMigration()

      expect(readTitles(table)).toEqual([
        `Ä${LONGEST_TITLE_END}`,
        `ä${'x'.repeat(53)} (2)`,
        `Ä${LONGEST_TITLE_END.slice(1)}y`,
        `ä${'x'.repeat(53)} (3)`
      ])
    })

    it('refuses a Title that differs only by the case of an umlaut from then on', () => {
      applyMigration()
      insertTitles(table, ['Öl'])

      expect(() => query(INSERT_TITLED_ROW[table], 'id-2', 'öl')).toThrow(
        /UNIQUE constraint failed/
      )
    })

    it('migrates an empty database', () => {
      applyMigration()

      expect(readTitles(table)).toEqual([])
    })
  }
)

describe('the Title letter case migration', () => {
  it('shows the new Title of a numbered Idea on the Ideas merged into it, and changes nothing else', () => {
    for (const statement of [
      "INSERT INTO accounts (id, provider, subject, display_name) VALUES ('account-1', 'github', '1', 'Ada Lovelace')",
      `INSERT INTO ideas (id, title, core_statement, idea_type, stage, merged_into_title, version) VALUES
        ('idea-holder', 'Äpfel', 'Apples', 'software', 'spark', NULL, 1),
        ('idea-original', 'Fruit', 'Fruit', 'software', 'spark', 'äpfel', 2),
        ('idea-orphan', 'Pears', 'Pears', 'software', 'spark', 'äpfel', 2)`,
      `INSERT INTO ideas (id, title, core_statement, idea_type, stage, shelved_from, scale, first_step, graduation_link, hand_off_brief, agent_hand_off_brief, agent_hand_off_brief_agent_name, version)
        VALUES ('idea-merged', 'äpfel', 'More apples', 'software', 'shelved', 'ready', 'small', 'Pick one', 'https://example.com', 'Brief', 'Richer brief', 'Claude', 4)`,
      `INSERT INTO links (id, type, from_idea_id, to_idea_id) VALUES
        ('link-1', 'merged-into', 'idea-original', 'idea-merged'),
        ('link-2', 'builds-on', 'idea-holder', 'idea-merged')`,
      "INSERT INTO contributions (id, idea_id, kind, body, account_id, created_at) VALUES ('c-1', 'idea-merged', 'captured', 'More apples', 'account-1', 1)",
      `INSERT INTO problems (id, title, statement, version, created_at) VALUES
        ('problem-holder', 'Öl', 'Oil runs out', 1, 1),
        ('problem-later', 'öl', 'Oil goes bad', 2, 2)`,
      "INSERT INTO idea_problems (idea_id, problem_id, linked_at) VALUES ('idea-merged', 'problem-later', 3)"
    ]) {
      query(statement)
    }
    const readRows = (table: string) =>
      query(`SELECT * FROM ${table} ORDER BY rowid`) as {id?: string}[]
    const changes: Record<string, object> = {
      'idea-original': {merged_into_title: 'äpfel (2)'},
      'idea-merged': {title: 'äpfel (2)'},
      'problem-later': {title: 'öl (2)'}
    }
    const tables = [
      'ideas',
      'links',
      'contributions',
      'problems',
      'idea_problems'
    ]
    const expected = tables.map((table) =>
      readRows(table).map((row) => ({...row, ...changes[row.id ?? '']}))
    )

    applyMigration()

    expect(tables.map(readRows)).toEqual(expected)
  })
})
