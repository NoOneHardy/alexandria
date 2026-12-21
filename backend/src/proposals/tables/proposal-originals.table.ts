import {sqliteTable, text} from 'drizzle-orm/sqlite-core'
import {ideas} from '../../ideas/index.ts'
import {proposals} from './proposals.table.ts'

export const proposalOriginals = sqliteTable('proposal_originals', {
  id: text('id').primaryKey(),
  proposalId: text('proposal_id')
    .notNull()
    .references(() => proposals.id, {onDelete: 'cascade'}),
  ideaId: text('idea_id').references(() => ideas.id, {onDelete: 'set null'}),
  deletedIdeaTitle: text('deleted_idea_title')
})
