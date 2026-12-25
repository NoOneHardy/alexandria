import {sql} from 'drizzle-orm'
import {integer, sqliteTable, text, uniqueIndex} from 'drizzle-orm/sqlite-core'

export const problems = sqliteTable(
  'problems',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    statement: text('statement').notNull(),
    version: integer('version').notNull(),
    createdAt: integer('created_at', {mode: 'timestamp_ms'})
  },
  (table) => [
    uniqueIndex('problems_title_unique').on(sql`fold_title(${table.title})`)
  ]
)
