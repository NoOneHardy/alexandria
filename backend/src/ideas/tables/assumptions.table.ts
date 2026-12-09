import type {AssumptionState} from '@alexandria/common/assumption-state-schema'
import {sqliteTable, text} from 'drizzle-orm/sqlite-core'
import {ideas} from './ideas.table.ts'

export const assumptions = sqliteTable('assumptions', {
  id: text('id').primaryKey(),
  ideaId: text('idea_id')
    .notNull()
    .references(() => ideas.id, {onDelete: 'cascade'}),
  text: text('text').notNull(),
  state: text('state').$type<AssumptionState>().notNull(),
  note: text('note')
})
