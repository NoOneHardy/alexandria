import {integer, sqliteTable, text} from 'drizzle-orm/sqlite-core'
import {ideas} from './ideas.table.ts'

export const questions = sqliteTable('questions', {
  id: text('id').primaryKey(),
  ideaId: text('idea_id')
    .notNull()
    .references(() => ideas.id, {onDelete: 'cascade'}),
  text: text('text').notNull(),
  blocking: integer('blocking', {mode: 'boolean'}).notNull(),
  answer: text('answer')
})
