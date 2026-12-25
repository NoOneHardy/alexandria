import {describe, expect, it} from 'vitest'
import {openDatabase} from './open-database.ts'
import {migrateDatabaseFileInHooks} from './testing/migrate-database-file-in-hooks.ts'

const MIGRATION_BEFORE_AUTHORS_AND_TIMES = '0011_idea_graduation'

const databaseFile = migrateDatabaseFileInHooks(
  MIGRATION_BEFORE_AUTHORS_AND_TIMES
)

function insertContributions(): void {
  databaseFile.query(
    "INSERT INTO accounts (id, provider, subject, display_name) VALUES ('account-1', 'github', '1', 'Ada Lovelace')"
  )
  databaseFile.query(
    "INSERT INTO ideas (id, title, core_statement, idea_type, stage, version) VALUES ('idea-1', 'Kettle', 'A kettle that remembers', 'software', 'spark', 4)"
  )
  databaseFile.query(
    "INSERT INTO questions (id, idea_id, text, blocking, answer) VALUES ('question-1', 'idea-1', 'Who drinks tea?', 0, NULL)"
  )
  // Shares the client's id, so that only its model tells it apart.
  databaseFile.query(
    "INSERT INTO oidc_models (model, id, payload) VALUES ('AccessToken', 'agent-named', '{}')"
  )
  databaseFile.query(
    `INSERT INTO oidc_models (model, id, payload) VALUES ('Client', 'agent-named', '{"client_id":"agent-named","client_name":"Claude"}')`
  )
  databaseFile.query(`INSERT INTO contributions (id, idea_id, kind, body, account_id, agent_client_id, question_id, previous_body) VALUES
      ('c-3', 'idea-1', 'captured', 'A kettle', 'account-1', NULL, NULL, NULL),
      ('c-1', 'idea-1', 'question-added', 'Who drinks tea?', 'account-1', 'agent-named', 'question-1', NULL),
      ('c-2', 'idea-1', 'title-changed', 'Kettle', 'account-1', 'agent-gone', NULL, 'Title 0')`)
}

describe('the Contribution authors and times migration', () => {
  it('names the Agent from its client, or as unnamed once the client is gone', () => {
    insertContributions()

    const db = openDatabase(databaseFile.databasePath)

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

  it('leaves every earlier Contribution without a time, since none was recorded', () => {
    insertContributions()

    const db = openDatabase(databaseFile.databasePath)

    expect(
      db.$client
        .prepare('SELECT created_at FROM contributions ORDER BY rowid')
        .all()
    ).toEqual([{created_at: null}, {created_at: null}, {created_at: null}])
    db.$client.close()
  })

  it('keeps every other column of every Contribution', () => {
    insertContributions()

    const db = openDatabase(databaseFile.databasePath)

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
    const db = openDatabase(databaseFile.databasePath)

    expect(
      db.$client.prepare('SELECT count(*) AS count FROM contributions').get()
    ).toEqual({count: 0})
    db.$client.close()
  })
})
