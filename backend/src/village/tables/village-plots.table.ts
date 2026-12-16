import {sql} from 'drizzle-orm'
import {integer, sqliteTable, text, uniqueIndex} from 'drizzle-orm/sqlite-core'
import {ideas} from '../../ideas/index.ts'
import {problems} from '../../problems/index.ts'

export const villagePlots = sqliteTable(
  'village_plots',
  {
    ideaId: text('idea_id')
      .primaryKey()
      .references(() => ideas.id, {onDelete: 'cascade'}),
    // The Neighbourhood's Problem, or null for the Brickyard.
    problemId: text('problem_id').references(() => problems.id, {
      onDelete: 'cascade'
    }),
    slot: integer('slot').notNull()
  },
  (table) => [
    // SQLite counts every null as distinct, so the Brickyard is keyed as ''.
    uniqueIndex('village_plots_home_slot_unique').on(
      sql`coalesce(${table.problemId}, '')`,
      table.slot
    )
  ]
)

export type VillagePlot = typeof villagePlots.$inferSelect
