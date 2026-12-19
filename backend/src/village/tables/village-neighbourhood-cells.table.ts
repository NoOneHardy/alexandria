import {integer, primaryKey, sqliteTable, text} from 'drizzle-orm/sqlite-core'
import {problems} from '../../problems/index.ts'

export const villageNeighbourhoodCells = sqliteTable(
  'village_neighbourhood_cells',
  {
    problemId: text('problem_id')
      .notNull()
      .references(() => problems.id, {onDelete: 'cascade'}),
    // Counted from 0 in the order the Neighbourhood took its cells, so a plot's
    // slot tells which cell it lies in.
    cellNumber: integer('cell_number').notNull(),
    // The cell's place on the outward spiral, counted from its centre.
    location: integer('location').notNull().unique()
  },
  (table) => [primaryKey({columns: [table.problemId, table.cellNumber]})]
)

export type VillageNeighbourhoodCell =
  typeof villageNeighbourhoodCells.$inferSelect
