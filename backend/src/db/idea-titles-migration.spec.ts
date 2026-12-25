import {describe, expect, it} from 'vitest'
import {openDatabase} from './open-database.ts'
import {migrateDatabaseFileInHooks} from './testing/migrate-database-file-in-hooks.ts'

const MIGRATION_BEFORE_TITLES = '0009_idea_shelved_from'

// Inserted out of id order, so the Titles follow insertion, not the ids.
const IDEAS_BEFORE = [
  {
    id: 'idea-c',
    core_statement: 'A shelf that tells you which jar is nearly empty',
    idea_type: 'physical-product',
    stage: 'shelved',
    shelved_from: 'explored',
    scale: 'small',
    first_step: null,
    version: 7
  },
  {
    id: 'idea-a',
    core_statement: 'A kettle that remembers how each person takes tea',
    idea_type: 'software',
    stage: 'ready',
    shelved_from: null,
    scale: 'large',
    first_step: 'Sketch the settings screen',
    version: 12
  },
  {
    id: 'idea-b',
    core_statement: 'A stray thought about rain',
    idea_type: 'other',
    stage: null,
    shelved_from: null,
    scale: null,
    first_step: null,
    version: 1
  }
]

const databaseFile = migrateDatabaseFileInHooks(MIGRATION_BEFORE_TITLES)

function insertIdeasWithTheirParts(): void {
  databaseFile.query(
    "INSERT INTO accounts (id, provider, subject, display_name) VALUES ('account-1', 'github', '1', 'Ada Lovelace')"
  )
  databaseFile.query(
    "INSERT INTO problems (id, statement, version) VALUES ('problem-1', 'Tea is never made the way I like it', 1)"
  )
  for (const idea of IDEAS_BEFORE) {
    databaseFile.query(
      'INSERT INTO ideas (id, core_statement, idea_type, stage, shelved_from, scale, first_step, version) VALUES (@id, @core_statement, @idea_type, @stage, @shelved_from, @scale, @first_step, @version)',
      idea
    )
  }
  databaseFile.query(
    "INSERT INTO idea_problems (idea_id, problem_id) VALUES ('idea-a', 'problem-1')"
  )
  databaseFile.query(
    "INSERT INTO questions (id, idea_id, text, blocking, answer) VALUES ('question-1', 'idea-a', 'Who drinks tea?', 1, 'Everyone at home')"
  )
  databaseFile.query(
    "INSERT INTO assumptions (id, idea_id, text, state, note) VALUES ('assumption-1', 'idea-c', 'Jars are glass', 'refuted', 'Some are tins')"
  )
  const insertContribution =
    'INSERT INTO contributions (id, idea_id, kind, body, question_id, assumption_id, note, account_id, agent_client_id) VALUES (@id, @idea_id, @kind, @body, @question_id, @assumption_id, @note, @account_id, @agent_client_id)'
  const contributions = [
    ['c-1', 'idea-c', 'captured', 'A shelf', null, null, null, null],
    [
      'c-2',
      'idea-c',
      'assumption-state-changed',
      'refuted',
      null,
      'assumption-1',
      'Some are tins',
      'agent-1'
    ],
    ['c-3', 'idea-a', 'captured', 'A kettle', null, null, null, null],
    [
      'c-4',
      'idea-a',
      'question-answered',
      'Everyone at home',
      'question-1',
      null,
      null,
      null
    ],
    [
      'c-5',
      'idea-b',
      'captured',
      'A stray thought',
      null,
      null,
      null,
      'agent-1'
    ]
  ] as const
  for (const [
    id,
    ideaId,
    kind,
    body,
    questionId,
    assumptionId,
    note,
    agent
  ] of contributions) {
    databaseFile.query(insertContribution, {
      id,
      idea_id: ideaId,
      kind,
      body,
      question_id: questionId,
      assumption_id: assumptionId,
      note,
      account_id: 'account-1',
      agent_client_id: agent
    })
  }
}

function readAll(table: string): unknown[] {
  return databaseFile.query(`SELECT * FROM ${table} ORDER BY rowid`)
}

interface Parts {
  contributions: unknown[]
  questions: unknown[]
  assumptions: unknown[]
  ideaProblems: unknown[]
  problems: unknown[]
}

function readParts(): Parts {
  return {
    contributions: readAll('contributions'),
    questions: readAll('questions'),
    assumptions: readAll('assumptions'),
    ideaProblems: readAll('idea_problems'),
    problems: readAll('problems')
  }
}

describe('the Idea Titles migration', () => {
  it('names existing Ideas Title 0, Title 1, … in the order they were captured', () => {
    insertIdeasWithTheirParts()

    const db = openDatabase(databaseFile.databasePath)

    expect(
      db.$client.prepare('SELECT id, title FROM ideas ORDER BY rowid').all()
    ).toEqual([
      {id: 'idea-c', title: 'Title 0'},
      {id: 'idea-a', title: 'Title 1'},
      {id: 'idea-b', title: 'Title 2'}
    ])
    db.$client.close()
  })

  it('keeps every other column of every Idea, in the same order', () => {
    insertIdeasWithTheirParts()

    const db = openDatabase(databaseFile.databasePath)

    expect(
      db.$client
        .prepare(
          'SELECT id, core_statement, idea_type, stage, shelved_from, scale, first_step, version FROM ideas ORDER BY rowid'
        )
        .all()
    ).toEqual(IDEAS_BEFORE)
    db.$client.close()
  })

  it('keeps Contributions, Questions, Assumptions and Problem links, and adds no Contribution', () => {
    insertIdeasWithTheirParts()
    const before = readParts()

    openDatabase(databaseFile.databasePath).$client.close()

    const after = readParts()
    // Later migrations add columns to Contributions.
    expect(after).toMatchObject({
      ...before,
      contributions: before.contributions.map((contribution) => ({
        ...(contribution as object),
        previous_body: null
      }))
    })
  })

  it('leaves the Title required, with no default', () => {
    const db = openDatabase(databaseFile.databasePath)

    expect(
      db.$client
        .prepare(
          "SELECT \"notnull\", dflt_value FROM pragma_table_info('ideas') WHERE name = 'title'"
        )
        .get()
    ).toEqual({notnull: 1, dflt_value: null})
    db.$client.close()
  })

  it('refuses a Title that differs from a backfilled one only by case', () => {
    insertIdeasWithTheirParts()

    const db = openDatabase(databaseFile.databasePath)

    expect(() =>
      db.$client
        .prepare(
          "INSERT INTO ideas (id, title, core_statement, idea_type, version) VALUES ('idea-d', 'title 0', 'Another', 'other', 1)"
        )
        .run()
    ).toThrow(/UNIQUE constraint failed/)
    db.$client.close()
  })

  it('migrates a database without Ideas', () => {
    const db = openDatabase(databaseFile.databasePath)

    expect(db.$client.prepare('SELECT * FROM ideas').all()).toEqual([])
    db.$client.close()
  })
})
