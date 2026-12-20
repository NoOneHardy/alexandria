import type {LinkType} from '@alexandria/common/link-type-schema'
import {sqliteTable, text, uniqueIndex} from 'drizzle-orm/sqlite-core'
import {ideas} from './ideas.table.ts'

export const links = sqliteTable(
  'links',
  {
    id: text('id').primaryKey(),
    type: text('type').$type<LinkType>().notNull(),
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
