import {integer, primaryKey, sqliteTable, text} from 'drizzle-orm/sqlite-core'
import {problems} from '../../problems/index.ts'
import {ideas} from './ideas.table.ts'

export const ideaProblems = sqliteTable(
  'idea_problems',
  {
    ideaId: text('idea_id')
      .notNull()
      .references(() => ideas.id, {onDelete: 'cascade'}),
    problemId: text('problem_id')
      .notNull()
      .references(() => problems.id),
    linkedAt: integer('linked_at', {mode: 'timestamp_ms'})
  },
  (table) => [primaryKey({columns: [table.ideaId, table.problemId]})]
)
