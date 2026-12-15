import {integer, sqliteTable, text} from 'drizzle-orm/sqlite-core'
import {ideas} from '../../ideas/index.ts'

export const villagePlots = sqliteTable('village_plots', {
  ideaId: text('idea_id')
    .primaryKey()
    .references(() => ideas.id, {onDelete: 'cascade'}),
  slot: integer('slot').notNull().unique()
})

export type VillagePlot = typeof villagePlots.$inferSelect
