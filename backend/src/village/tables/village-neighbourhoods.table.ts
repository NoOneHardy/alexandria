import {integer, sqliteTable, text} from 'drizzle-orm/sqlite-core'
import {problems} from '../../problems/index.ts'

export const villageNeighbourhoods = sqliteTable('village_neighbourhoods', {
  problemId: text('problem_id')
    .primaryKey()
    .references(() => problems.id, {onDelete: 'cascade'}),
  // The Neighbourhood's place on the outward spiral, counted from its centre.
  location: integer('location').notNull().unique()
})

export type VillageNeighbourhood = typeof villageNeighbourhoods.$inferSelect
