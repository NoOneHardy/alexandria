import {randomUUID} from 'node:crypto'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {DecidedProposal} from '@alexandria/common/decided-proposal-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {proposalStateSchema} from '@alexandria/common/proposal-state-schema'
import {and, eq, getTableColumns, type SQL, sql} from 'drizzle-orm'
import {alias} from 'drizzle-orm/sqlite-core'
import {accounts as accountsTable} from '../accounts/index.ts'
import type {Database} from '../db/models/database.ts'
import {type Ideas, ideas as ideasTable} from '../ideas/index.ts'
import type {Actor} from '../shared/models/actor.ts'
import {ProposalAlreadyDecidedError} from './errors/proposal-already-decided.error.ts'
import {ProposalNotFoundError} from './errors/proposal-not-found.error.ts'
import {ProposalStaleError} from './errors/proposal-stale.error.ts'
import type {Proposals} from './models/proposals.ts'
import {proposals as proposalsTable} from './tables/proposals.table.ts'

type OpenProposal = Proposal & {ideaId: string}
type Decision = Pick<typeof proposalsTable.$inferInsert, 'state'> &
  Partial<Pick<Proposal, 'approvedCoreStatement' | 'rejectionReason'>>

const {open, approved, rejected, stale} = proposalStateSchema.enum
const decidingAccounts = alias(accountsTable, 'deciding_accounts')
const {deletedIdeaTitle, ...proposalColumns} = getTableColumns(proposalsTable)

export function createProposals(db: Database, ideas: Ideas): Proposals {
  function findProposals(condition?: SQL): Proposal[] {
    return db
      .select({
        ...proposalColumns,
        ideaTitle: sql<string>`coalesce(${ideasTable.title}, ${deletedIdeaTitle})`,
        accountName: accountsTable.displayName,
        decidingAccountName: decidingAccounts.displayName
      })
      .from(proposalsTable)
      .innerJoin(accountsTable, eq(proposalsTable.accountId, accountsTable.id))
      .leftJoin(
        decidingAccounts,
        eq(proposalsTable.decidingAccountId, decidingAccounts.id)
      )
      .leftJoin(ideasTable, eq(proposalsTable.ideaId, ideasTable.id))
      .where(condition)
      .orderBy(sql`${proposalsTable}.rowid`)
      .all()
      .map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
        decidedAt: row.decidedAt?.toISOString() ?? null
      }))
  }

  function findProposal(proposalId: string): Proposal {
    const [proposal] = findProposals(eq(proposalsTable.id, proposalId))
    if (proposal === undefined) throw new ProposalNotFoundError(proposalId)
    return proposal
  }

  function findOpenProposal(proposalId: string): OpenProposal {
    const {ideaId, ...proposal} = findProposal(proposalId)
    if (proposal.state === approved || proposal.state === rejected) {
      throw new ProposalAlreadyDecidedError(proposalId, proposal.state)
    }
    if (proposal.state === stale || ideaId === null) {
      throw new ProposalStaleError(proposalId)
    }
    return {...proposal, ideaId}
  }

  function matchesOpenOfIdea(ideaId: string): SQL | undefined {
    return and(
      eq(proposalsTable.ideaId, ideaId),
      eq(proposalsTable.state, open)
    )
  }

  function turnStale(ideaId: string): void {
    db.update(proposalsTable)
      .set({state: stale})
      .where(matchesOpenOfIdea(ideaId))
      .run()
  }

  function saveDecision(
    actor: Actor,
    proposalId: string,
    decision: Decision
  ): void {
    db.update(proposalsTable)
      .set({
        ...decision,
        decidingAccountId: actor.accountId,
        decidedAt: new Date()
      })
      .where(eq(proposalsTable.id, proposalId))
      .run()
  }

  ideas.subscribe({
    afterCoreStatementChange: turnStale,
    afterMerge: turnStale,
    beforeDeletion({id, title}) {
      turnStale(id)
      db.update(proposalsTable)
        .set({deletedIdeaTitle: title})
        .where(eq(proposalsTable.ideaId, id))
        .run()
    }
  })

  return {
    proposeCoreStatement(actor, {ideaId, coreStatement, reason}) {
      ideas.refuseUnchangeable(ideaId)
      const id = randomUUID()
      db.insert(proposalsTable)
        .values({
          id,
          kind: proposalKindSchema.enum['core-statement-rewrite'],
          state: open,
          ideaId,
          coreStatement,
          reason,
          accountId: actor.accountId,
          agentClientId: actor.agent.clientId,
          agentName: actor.agent.name,
          createdAt: new Date()
        })
        .run()
      return findProposal(id)
    },
    list({state} = {}) {
      return findProposals(
        state === undefined ? undefined : eq(proposalsTable.state, state)
      )
    },
    listOpenForIdea(ideaId) {
      ideas.get(ideaId)
      return findProposals(matchesOpenOfIdea(ideaId))
    },
    approve(actor, {proposalId, coreStatement}) {
      return db.transaction(() => {
        const proposal = findOpenProposal(proposalId)
        const approvedCoreStatement = coreStatement ?? proposal.coreStatement
        saveDecision(actor, proposalId, {
          state: approved,
          approvedCoreStatement
        })
        ideas.applyApprovedRewrite(actor, {
          ideaId: proposal.ideaId,
          coreStatement: approvedCoreStatement,
          proposal: describeProposal(proposal)
        })
        return findProposal(proposalId)
      })
    },
    reject(actor, {proposalId, rejectionReason = null}) {
      return db.transaction(() => {
        const proposal = findOpenProposal(proposalId)
        saveDecision(actor, proposalId, {state: rejected, rejectionReason})
        ideas.recordRejectedRewrite(actor, {
          ideaId: proposal.ideaId,
          proposal: describeProposal(proposal),
          rejectionReason
        })
        return findProposal(proposalId)
      })
    }
  }
}

function describeProposal({
  id,
  coreStatement,
  reason,
  agentName
}: Proposal): DecidedProposal {
  return {id, coreStatement, reason, agentName}
}
