import type {ContributionKind} from '@alexandria/common/contribution-kind-schema'
import {integer, sqliteTable, text} from 'drizzle-orm/sqlite-core'
import {accounts} from '../../accounts/index.ts'
import {assumptions} from './assumptions.table.ts'
import {ideas} from './ideas.table.ts'
import {questions} from './questions.table.ts'

export const contributions = sqliteTable('contributions', {
  id: text('id').primaryKey(),
  ideaId: text('idea_id')
    .notNull()
    .references(() => ideas.id, {onDelete: 'cascade'}),
  kind: text('kind').$type<ContributionKind>().notNull(),
  body: text('body').notNull(),
  questionId: text('question_id').references(() => questions.id),
  assumptionId: text('assumption_id').references(() => assumptions.id),
  note: text('note'),
  previousBody: text('previous_body'),
  accountId: text('account_id')
    .notNull()
    .references(() => accounts.id),
  agentClientId: text('agent_client_id'),
  // Stored rather than joined: the storage cleanup deletes OIDC clients left without a grant.
  agentName: text('agent_name'),
  createdAt: integer('created_at', {mode: 'timestamp_ms'})
})
