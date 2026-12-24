import {sqliteTable, text} from 'drizzle-orm/sqlite-core'
import {ideas} from '../../ideas/index.ts'

export const customBuildingSets = sqliteTable('custom_building_sets', {
  ideaId: text('idea_id')
    .primaryKey()
    .references(() => ideas.id, {onDelete: 'cascade'}),
  // Names the directory of the set's files, a new one for every set.
  setId: text('set_id').notNull(),
  // Stored rather than joined: the storage cleanup deletes OIDC clients left without a grant.
  agentName: text('agent_name').notNull()
})
