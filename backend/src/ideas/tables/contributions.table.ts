import type {ContributionKind} from '@alexandria/common/contribution-kind-schema'
import {sqliteTable, text} from 'drizzle-orm/sqlite-core'
import {accounts} from '../../accounts/index.ts'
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
  accountId: text('account_id')
    .notNull()
    .references(() => accounts.id),
  agentClientId: text('agent_client_id')
})
