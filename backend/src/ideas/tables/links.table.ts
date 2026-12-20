import {sqliteTable, text, uniqueIndex} from 'drizzle-orm/sqlite-core'
import type {StoredLinkType} from '../models/stored-link-type.ts'
import {ideas} from './ideas.table.ts'

export const links = sqliteTable(
  'links',
  {
    id: text('id').primaryKey(),
    type: text('type').$type<StoredLinkType>().notNull(),
    fromIdeaId: text('from_idea_id')
      .notNull()
      .references(() => ideas.id, {onDelete: 'cascade'}),
    toIdeaId: text('to_idea_id')
      .notNull()
      .references(() => ideas.id, {onDelete: 'cascade'})
  },
  (table) => [
    uniqueIndex('links_type_and_ideas_unique').on(
      table.type,
      table.fromIdeaId,
      table.toIdeaId
    )
  ]
)
