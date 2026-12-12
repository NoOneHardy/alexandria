import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import BetterSqlite3 from 'better-sqlite3'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {openDatabase} from './open-database.ts'
import {migrateUpTo} from './testing/migrate-up-to.ts'

const MIGRATION_BEFORE_AUTHORS_AND_TIMES = '0011_idea_graduation'

let directory: string
let databasePath: string

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'alexandria-'))
  databasePath = join(directory, 'alexandria.db')
  migrateUpTo(databasePath, MIGRATION_BEFORE_AUTHORS_AND_TIMES)
})

afterEach(() => {
  rmSync(directory, {recursive: true, force: true})
})

// Inserted out of id order, so the order that survives is the insertion order.
function insertContributions(): void {
  const client = new BetterSqlite3(databasePath)
  try {
    client.exec(`
      INSERT INTO accounts (id, provider, subject, display_name) VALUES ('account-1', 'github', '1', 'Ada Lovelace');
      INSERT INTO ideas (id, title, core_statement, idea_type, stage, version) VALUES ('idea-1', 'Kettle', 'A kettle that remembers', 'software', 'spark', 4);
      INSERT INTO questions (id, idea_id, text, blocking, answer) VALUES ('question-1', 'idea-1', 'Who drinks tea?', 0, NULL);
      INSERT INTO oidc_models (model, id, payload) VALUES ('Client', 'agent-named', '{"client_id":"agent-named","client_name":"Claude"}');
      INSERT INTO contributions (id, idea_id, kind, body, account_id, agent_client_id, question_id, previous_body) VALUES
        ('c-3', 'idea-1', 'captured', 'A kettle', 'account-1', NULL, NULL, NULL),
        ('c-1', 'idea-1', 'question-added', 'Who drinks tea?', 'account-1', 'agent-named', 'question-1', NULL),
        ('c-2', 'idea-1', 'title-changed', 'Kettle', 'account-1', 'agent-gone', NULL, 'Title 0');
    `)
  } finally {
    client.close()
  }
}

describe('the Contribution authors and times migration', () => {
  it('names the Agent from its client, or as unnamed once the client is gone', () => {
    insertContributions()

    const db = openDatabase(databasePath)

    expect(
      db.$client
        .prepare(
          'SELECT id, agent_client_id, agent_name FROM contributions ORDER BY rowid'
        )
        .all()
    ).toEqual([
      {id: 'c-3', agent_client_id: null, agent_name: null},
      {id: 'c-1', agent_client_id: 'agent-named', agent_name: 'Claude'},
      {id: 'c-2', agent_client_id: 'agent-gone', agent_name: 'Unnamed agent'}
    ])
    db.$client.close()
  })

  it('gives every earlier Contribution the time of the migration', () => {
    insertContributions()
    const before = Math.floor(Date.now() / 1000) * 1000

    const db = openDatabase(databasePath)

    const times = db.$client
      .prepare('SELECT created_at AS createdAt FROM contributions')
      .all() as {createdAt: number}[]
    for (const {createdAt} of times) {
      expect(createdAt).toBeGreaterThanOrEqual(before)
      expect(createdAt).toBeLessThanOrEqual(Date.now())
    }
    db.$client.close()
  })

  it('keeps every other column of every Contribution, in the same order', () => {
    insertContributions()

    const db = openDatabase(databasePath)

    expect(
      db.$client
        .prepare(
          'SELECT id, idea_id, kind, body, account_id, question_id, assumption_id, note, previous_body FROM contributions ORDER BY rowid'
        )
        .all()
    ).toEqual([
      {
        id: 'c-3',
        idea_id: 'idea-1',
        kind: 'captured',
        body: 'A kettle',
        account_id: 'account-1',
        question_id: null,
        assumption_id: null,
        note: null,
        previous_body: null
      },
      {
        id: 'c-1',
        idea_id: 'idea-1',
        kind: 'question-added',
        body: 'Who drinks tea?',
        account_id: 'account-1',
        question_id: 'question-1',
        assumption_id: null,
        note: null,
        previous_body: null
      },
      {
        id: 'c-2',
        idea_id: 'idea-1',
        kind: 'title-changed',
        body: 'Kettle',
        account_id: 'account-1',
        question_id: null,
        assumption_id: null,
        note: null,
        previous_body: 'Title 0'
      }
    ])
    db.$client.close()
  })

  it('migrates an empty database', () => {
    const db = openDatabase(databasePath)

    expect(
      db.$client.prepare('SELECT count(*) AS count FROM contributions').get()
    ).toEqual({count: 0})
    db.$client.close()
  })
})
