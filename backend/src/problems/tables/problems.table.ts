import {integer, sqliteTable, text} from 'drizzle-orm/sqlite-core'

export const problems = sqliteTable('problems', {
  id: text('id').primaryKey(),
  statement: text('statement').notNull(),
  version: integer('version').notNull()
})
