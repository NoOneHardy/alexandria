import {randomUUID} from 'node:crypto'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {CoreStatementProposal} from '@alexandria/common/core-statement-proposal-schema'
import type {DecidedCoreStatementProposal} from '@alexandria/common/decided-core-statement-proposal-schema'
import type {DecidedMergeProposal} from '@alexandria/common/decided-merge-proposal-schema'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {type Proposal, proposalSchema} from '@alexandria/common/proposal-schema'
import {proposalStateSchema} from '@alexandria/common/proposal-state-schema'
import {and, eq, getTableColumns, inArray, or, type SQL, sql} from 'drizzle-orm'
import {alias} from 'drizzle-orm/sqlite-core'
import {accounts as accountsTable} from '../accounts/index.ts'
import type {Database} from '../db/models/database.ts'
import {type Ideas, ideas as ideasTable} from '../ideas/index.ts'
import type {Actor} from '../shared/models/actor.ts'
import type {AgentActor} from '../shared/models/agent-actor.ts'
import {ProposalAlreadyDecidedError} from './errors/proposal-already-decided.error.ts'
import {ProposalNotFoundError} from './errors/proposal-not-found.error.ts'
import {ProposalStaleError} from './errors/proposal-stale.error.ts'
import {ProposalWithoutTitleError} from './errors/proposal-without-title.error.ts'
import type {Proposals} from './models/proposals.ts'
import {proposalOriginals as proposalOriginalsTable} from './tables/proposal-originals.table.ts'
import {proposals as proposalsTable} from './tables/proposals.table.ts'

type ProposalInsert = typeof proposalsTable.$inferInsert
type ProposalDraft = Pick<
  ProposalInsert,
  'kind' | 'ideaId' | 'title' | 'coreStatement' | 'ideaType' | 'reason'
>
type Decision = Pick<
  ProposalInsert,
  'state' | 'approvedTitle' | 'approvedCoreStatement' | 'rejectionReason'
>

const {'core-statement-rewrite': coreStatementRewrite, merge} =
  proposalKindSchema.enum
const {open, approved, rejected, stale} = proposalStateSchema.enum
const decidingAccounts = alias(accountsTable, 'deciding_accounts')
const {deletedIdeaTitle, ...proposalColumns} = getTableColumns(proposalsTable)

export function createProposals(db: Database, ideas: Ideas): Proposals {
  function findOriginals(proposalId: string): MergeProposal['originals'] {
    return db
      .select({
        id: proposalOriginalsTable.ideaId,
        title: sql<string>`coalesce(${ideasTable.title}, ${proposalOriginalsTable.deletedIdeaTitle})`
      })
      .from(proposalOriginalsTable)
      .leftJoin(ideasTable, eq(proposalOriginalsTable.ideaId, ideasTable.id))
      .where(eq(proposalOriginalsTable.proposalId, proposalId))
      .orderBy(sql`${proposalOriginalsTable}.rowid`)
      .all()
  }

  function findProposals(condition?: SQL): Proposal[] {
    return db
      .select({
        ...proposalColumns,
        ideaTitle: sql<
          string | null
        >`coalesce(${ideasTable.title}, ${deletedIdeaTitle})`,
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
      .map((row) =>
        proposalSchema.parse({
          ...row,
          ...(row.kind === merge ? {originals: findOriginals(row.id)} : {}),
          createdAt: row.createdAt.toISOString(),
          decidedAt: row.decidedAt?.toISOString() ?? null
        })
      )
  }

  function findProposal(proposalId: string): Proposal {
    const [proposal] = findProposals(eq(proposalsTable.id, proposalId))
    if (proposal === undefined) throw new ProposalNotFoundError(proposalId)
    return proposal
  }

  function findOpenProposal(proposalId: string): Proposal {
    const proposal = findProposal(proposalId)
    if (proposal.state === approved || proposal.state === rejected) {
      throw new ProposalAlreadyDecidedError(proposalId, proposal.state)
    }
    if (proposal.state === stale) throw new ProposalStaleError(proposalId)
    return proposal
  }

  function isMergeOf(ideaId: string): SQL {
    return inArray(
      proposalsTable.id,
      db
        .select({proposalId: proposalOriginalsTable.proposalId})
        .from(proposalOriginalsTable)
        .where(eq(proposalOriginalsTable.ideaId, ideaId))
    )
  }

  function concernsIdea(ideaId: string): SQL | undefined {
    return or(eq(proposalsTable.ideaId, ideaId), isMergeOf(ideaId))
  }

  function turnStale(condition: SQL | undefined): void {
    db.update(proposalsTable)
      .set({state: stale})
      .where(and(eq(proposalsTable.state, open), condition))
      .run()
  }

  function insertProposal(actor: AgentActor, draft: ProposalDraft): string {
    const id = randomUUID()
    db.insert(proposalsTable)
      .values({
        ...draft,
        id,
        state: open,
        accountId: actor.accountId,
        agentClientId: actor.agent.clientId,
        agentName: actor.agent.name,
        createdAt: new Date()
      })
      .run()
    return id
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

  function approveRewrite(
    actor: Actor,
    proposal: CoreStatementProposal,
    coreStatement: string
  ): void {
    saveDecision(actor, proposal.id, {
      state: approved,
      approvedCoreStatement: coreStatement
    })
    ideas.applyApprovedRewrite(actor, {
      ideaId: requireIdeaId(proposal.id, proposal.ideaId),
      coreStatement,
      proposal: describeRewrite(proposal)
    })
  }

  function approveMerge(
    actor: Actor,
    proposal: MergeProposal,
    {title, coreStatement}: Pick<MergeProposal, 'title' | 'coreStatement'>
  ): void {
    const approval = {
      approvedTitle: title,
      approvedCoreStatement: coreStatement
    }
    saveDecision(actor, proposal.id, {state: approved, ...approval})
    ideas.applyApprovedMerge(actor, {
      ideaIds: listOriginalIds(proposal),
      title,
      coreStatement,
      ideaType: proposal.ideaType,
      proposal: describeMerge({...proposal, ...approval})
    })
  }

  ideas.subscribe({
    afterCoreStatementChange(ideaId) {
      turnStale(eq(proposalsTable.ideaId, ideaId))
    },
    afterMerge(originalId) {
      turnStale(concernsIdea(originalId))
    },
    afterBecomingUnmergeable(ideaId) {
      turnStale(isMergeOf(ideaId))
    },
    beforeDeletion({id, title}) {
      turnStale(concernsIdea(id))
      db.update(proposalsTable)
        .set({deletedIdeaTitle: title})
        .where(eq(proposalsTable.ideaId, id))
        .run()
      db.update(proposalOriginalsTable)
        .set({deletedIdeaTitle: title})
        .where(eq(proposalOriginalsTable.ideaId, id))
        .run()
    }
  })

  return {
    proposeCoreStatement(actor, {ideaId, coreStatement, reason}) {
      ideas.refuseUnchangeable(ideaId)
      return findProposal(
        insertProposal(actor, {
          kind: coreStatementRewrite,
          ideaId,
          coreStatement,
          reason
        })
      )
    },
    proposeMerge(actor, {ideaIds, ...newIdea}) {
      return db.transaction(() => {
        ideas.refuseUnmergeable(ideaIds)
        const proposalId = insertProposal(actor, {kind: merge, ...newIdea})
        db.insert(proposalOriginalsTable)
          .values(
            ideaIds.map((ideaId) => ({id: randomUUID(), proposalId, ideaId}))
          )
          .run()
        return findProposal(proposalId)
      })
    },
    list({state} = {}) {
      return findProposals(
        state === undefined ? undefined : eq(proposalsTable.state, state)
      )
    },
    listOpenForIdea(ideaId) {
      ideas.get(ideaId)
      return findProposals(
        and(eq(proposalsTable.state, open), concernsIdea(ideaId))
      )
    },
    approve(actor, {proposalId, title, coreStatement}) {
      return db.transaction(() => {
        const proposal = findOpenProposal(proposalId)
        const approvedCoreStatement = coreStatement ?? proposal.coreStatement
        if (proposal.kind === merge) {
          approveMerge(actor, proposal, {
            title: title ?? proposal.title,
            coreStatement: approvedCoreStatement
          })
        } else {
          if (title !== undefined) {
            throw new ProposalWithoutTitleError(proposalId)
          }
          approveRewrite(actor, proposal, approvedCoreStatement)
        }
        return findProposal(proposalId)
      })
    },
    reject(actor, {proposalId, rejectionReason = null}) {
      return db.transaction(() => {
        const proposal = findOpenProposal(proposalId)
        saveDecision(actor, proposalId, {state: rejected, rejectionReason})
        if (proposal.kind === merge) {
          ideas.recordRejectedMerge(actor, {
            ideaIds: listOriginalIds(proposal),
            proposal: describeMerge(proposal),
            rejectionReason
          })
        } else {
          ideas.recordRejectedRewrite(actor, {
            ideaId: requireIdeaId(proposalId, proposal.ideaId),
            proposal: describeRewrite(proposal),
            rejectionReason
          })
        }
        return findProposal(proposalId)
      })
    }
  }
}

function requireIdeaId(proposalId: string, ideaId: string | null): string {
  if (ideaId === null) throw new ProposalStaleError(proposalId)
  return ideaId
}

function listOriginalIds({id, originals}: MergeProposal): string[] {
  return originals.map((original) => requireIdeaId(id, original.id))
}

function describeRewrite({
  kind,
  id,
  coreStatement,
  reason,
  agentName
}: CoreStatementProposal): DecidedCoreStatementProposal {
  return {kind, id, coreStatement, reason, agentName}
}

function describeMerge({
  kind,
  id,
  originals,
  title,
  coreStatement,
  ideaType,
  reason,
  agentName,
  approvedTitle,
  approvedCoreStatement
}: MergeProposal): DecidedMergeProposal {
  return {
    kind,
    id,
    originalTitles: originals.map((original) => original.title),
    title,
    coreStatement,
    ideaType,
    reason,
    agentName,
    approvedTitle,
    approvedCoreStatement
  }
}
