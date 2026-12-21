import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import BetterSqlite3 from 'better-sqlite3'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {openDatabase} from './open-database.ts'
import {migrateUpTo} from './testing/migrate-up-to.ts'

const MIGRATION_BEFORE_MERGE_PROPOSALS = '0021_agent_hand_off_briefs'
const DECIDED_PROPOSAL = {
  id: 'proposal-1',
  coreStatement: 'A kettle that brews tea the way each person likes it',
  reason: 'Brewing is what the kettle does',
  agentName: 'Claude'
}

let directory: string
let databasePath: string

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'alexandria-'))
  databasePath = join(directory, 'alexandria.db')
  migrateUpTo(databasePath, MIGRATION_BEFORE_MERGE_PROPOSALS)
})

afterEach(() => {
  rmSync(directory, {recursive: true, force: true})
})

function insertRowsBefore(): void {
  const client = new BetterSqlite3(databasePath)
  client.pragma('foreign_keys = OFF')
  try {
    client.exec(`
      INSERT INTO ideas (id, title, core_statement, idea_type, version)
        VALUES ('idea-1', 'Smart kettle', 'A kettle', 'software', 2);
      INSERT INTO proposals
        (id, kind, state, idea_id, core_statement, reason, account_id, agent_client_id, agent_name, created_at)
        VALUES ('proposal-1', 'core-statement-rewrite', 'rejected', 'idea-1', 'A better kettle', 'Better', 'account-1', 'client-1', 'Claude', 1);
    `)
    const insertContribution = client.prepare(
      "INSERT INTO contributions (id, idea_id, kind, body, account_id, decided_proposal) VALUES (?, 'idea-1', ?, 'A better kettle', 'account-1', ?)"
    )
    insertContribution.run('contribution-1', 'captured', null)
    insertContribution.run(
      'contribution-2',
      'core-statement-proposal-rejected',
      JSON.stringify(DECIDED_PROPOSAL)
    )
  } finally {
    client.close()
  }
}

describe('the Merge Proposals migration', () => {
  it('names the kind of every Proposal decided before, and leaves other Contributions without one', () => {
    insertRowsBefore()

    const db = openDatabase(databasePath)

    const rows = db.$client
      .prepare(
        'SELECT id, body, decided_proposal AS decidedProposal FROM contributions ORDER BY rowid'
      )
      .all() as {id: string; body: string; decidedProposal: string | null}[]
    expect(
      rows.map(({decidedProposal, ...row}) => ({
        ...row,
        decidedProposal:
          decidedProposal === null
            ? null
            : (JSON.parse(decidedProposal) as unknown)
      }))
    ).toEqual([
      {id: 'contribution-1', body: 'A better kettle', decidedProposal: null},
      {
        id: 'contribution-2',
        body: 'A better kettle',
        decidedProposal: {...DECIDED_PROPOSAL, kind: 'core-statement-rewrite'}
      }
    ])
    db.$client.close()
  })

  it('keeps every Proposal, with nothing of a Merge', () => {
    insertRowsBefore()

    const db = openDatabase(databasePath)

    expect(
      db.$client
        .prepare(
          'SELECT id, state, idea_id, core_statement, title, idea_type, approved_title FROM proposals'
        )
        .all()
    ).toEqual([
      {
        id: 'proposal-1',
        state: 'rejected',
        idea_id: 'idea-1',
        core_statement: 'A better kettle',
        title: null,
        idea_type: null,
        approved_title: null
      }
    ])
    db.$client.close()
  })

  it('migrates a database without Contributions', () => {
    const db = openDatabase(databasePath)

    expect(db.$client.prepare('SELECT * FROM contributions').all()).toEqual([])
    db.$client.close()
  })
})
