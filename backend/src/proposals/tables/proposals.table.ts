import type {ProposalKind} from '@alexandria/common/proposal-kind-schema'
import type {ProposalState} from '@alexandria/common/proposal-state-schema'
import {integer, sqliteTable, text} from 'drizzle-orm/sqlite-core'
import {accounts} from '../../accounts/index.ts'
import {ideas} from '../../ideas/index.ts'

export const proposals = sqliteTable('proposals', {
  id: text('id').primaryKey(),
  kind: text('kind').$type<ProposalKind>().notNull(),
  state: text('state').$type<ProposalState>().notNull(),
  ideaId: text('idea_id').references(() => ideas.id, {onDelete: 'set null'}),
  deletedIdeaTitle: text('deleted_idea_title'),
  coreStatement: text('core_statement').notNull(),
  reason: text('reason').notNull(),
  accountId: text('account_id')
    .notNull()
    .references(() => accounts.id),
  agentClientId: text('agent_client_id').notNull(),
  // Stored rather than joined: the storage cleanup deletes OIDC clients left without a grant.
  agentName: text('agent_name').notNull(),
  createdAt: integer('created_at', {mode: 'timestamp_ms'}).notNull(),
  approvedCoreStatement: text('approved_core_statement'),
  rejectionReason: text('rejection_reason'),
  decidingAccountId: text('deciding_account_id').references(() => accounts.id),
  decidedAt: integer('decided_at', {mode: 'timestamp_ms'})
})
