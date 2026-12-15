import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import BetterSqlite3 from 'better-sqlite3'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {openDatabase} from './open-database.ts'
import {migrateUpTo} from './testing/migrate-up-to.ts'

const MIGRATION_BEFORE_PROBLEM_AND_LINK_TIMES = '0013_problem_titles'

const EARLY_CAPTURE = Date.parse('2026-01-10T09:00:00Z')
const LATE_CAPTURE = Date.parse('2026-02-20T09:00:00Z')
const LATER_LINK = Date.parse('2026-03-05T09:00:00Z')

let directory: string
let databasePath: string

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'alexandria-'))
  databasePath = join(directory, 'alexandria.db')
  migrateUpTo(databasePath, MIGRATION_BEFORE_PROBLEM_AND_LINK_TIMES)
})

afterEach(() => {
  rmSync(directory, {recursive: true, force: true})
})

// idea-undated was captured before Contributions kept a time. problem-shared is
// linked to all three Ideas, problem-undated only to idea-undated, and
// problem-unlinked to none.
function insertLinkedProblems(): void {
  const client = new BetterSqlite3(databasePath)
  try {
    client.exec(`
      INSERT INTO accounts (id, provider, subject, display_name) VALUES ('account-1', 'github', '1', 'Ada Lovelace');
      INSERT INTO ideas (id, title, core_statement, idea_type, stage, version) VALUES
        ('idea-late', 'Late kettle', 'A kettle that sings', 'software', 'spark', 2),
        ('idea-early', 'Early kettle', 'A kettle that remembers', 'software', 'spark', 3),
        ('idea-undated', 'Old kettle', 'A kettle that whistles', 'software', 'spark', 1);
      INSERT INTO problems (id, title, statement, version) VALUES
        ('problem-shared', 'Cold tea', 'Tea goes cold', 2),
        ('problem-undated', 'Loud kitchens', 'Kitchens get loud', 1),
        ('problem-unlinked', 'Empty jars', 'Jars run empty', 4);
      INSERT INTO idea_problems (idea_id, problem_id) VALUES
        ('idea-late', 'problem-shared'),
        ('idea-early', 'problem-shared'),
        ('idea-undated', 'problem-shared'),
        ('idea-undated', 'problem-undated');
    `)
    client
      .prepare(
        `INSERT INTO contributions (id, idea_id, kind, body, account_id, created_at) VALUES
          ('c-late', 'idea-late', 'captured', 'A kettle that sings', 'account-1', @lateCapture),
          ('c-early', 'idea-early', 'captured', 'A kettle that remembers', 'account-1', @earlyCapture),
          ('c-early-linked', 'idea-early', 'problem-linked', 'Tea goes cold', 'account-1', @laterLink),
          ('c-undated', 'idea-undated', 'captured', 'A kettle that whistles', 'account-1', NULL)`
      )
      .run({
        lateCapture: LATE_CAPTURE,
        earlyCapture: EARLY_CAPTURE,
        laterLink: LATER_LINK
      })
  } finally {
    client.close()
  }
}

describe('the Problem and link times migration', () => {
  it("gives each link its Idea's creation time, or none when the Idea has none", () => {
    insertLinkedProblems()

    const db = openDatabase(databasePath)

    expect(
      db.$client
        .prepare(
          'SELECT idea_id, problem_id, linked_at FROM idea_problems ORDER BY rowid'
        )
        .all()
    ).toEqual([
      {
        idea_id: 'idea-late',
        problem_id: 'problem-shared',
        linked_at: LATE_CAPTURE
      },
      {
        idea_id: 'idea-early',
        problem_id: 'problem-shared',
        linked_at: EARLY_CAPTURE
      },
      {idea_id: 'idea-undated', problem_id: 'problem-shared', linked_at: null},
      {idea_id: 'idea-undated', problem_id: 'problem-undated', linked_at: null}
    ])
    db.$client.close()
  })

  it('gives each Problem the earliest creation time among its linked Ideas, or none', () => {
    insertLinkedProblems()

    const db = openDatabase(databasePath)

    expect(
      db.$client
        .prepare('SELECT id, created_at FROM problems ORDER BY rowid')
        .all()
    ).toEqual([
      {id: 'problem-shared', created_at: EARLY_CAPTURE},
      {id: 'problem-undated', created_at: null},
      {id: 'problem-unlinked', created_at: null}
    ])
    db.$client.close()
  })

  it('keeps every other column of every Problem and the rows that reference them', () => {
    insertLinkedProblems()

    const db = openDatabase(databasePath)

    expect(
      db.$client
        .prepare(
          'SELECT id, title, statement, version FROM problems ORDER BY rowid'
        )
        .all()
    ).toEqual([
      {
        id: 'problem-shared',
        title: 'Cold tea',
        statement: 'Tea goes cold',
        version: 2
      },
      {
        id: 'problem-undated',
        title: 'Loud kitchens',
        statement: 'Kitchens get loud',
        version: 1
      },
      {
        id: 'problem-unlinked',
        title: 'Empty jars',
        statement: 'Jars run empty',
        version: 4
      }
    ])
    expect(
      db.$client
        .prepare('SELECT id, created_at FROM contributions ORDER BY rowid')
        .all()
    ).toEqual([
      {id: 'c-late', created_at: LATE_CAPTURE},
      {id: 'c-early', created_at: EARLY_CAPTURE},
      {id: 'c-early-linked', created_at: LATER_LINK},
      {id: 'c-undated', created_at: null}
    ])
    db.$client.close()
  })

  it('migrates an empty database', () => {
    const db = openDatabase(databasePath)

    expect(
      db.$client
        .prepare(
          'SELECT (SELECT count(*) FROM problems) AS problems, (SELECT count(*) FROM idea_problems) AS links'
        )
        .get()
    ).toEqual({problems: 0, links: 0})
    db.$client.close()
  })
})
