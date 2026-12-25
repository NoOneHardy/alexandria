import {and, eq, ne, sql} from 'drizzle-orm'
import type {AnySQLiteColumn, SQLiteTable} from 'drizzle-orm/sqlite-core'
import type {Database} from '../db/models/database.ts'

type TitledTable = SQLiteTable & {
  id: AnySQLiteColumn<{data: string; notNull: true}>
  title: AnySQLiteColumn<{data: string; notNull: true}>
}

export function findTitleHolder(
  db: Database,
  table: TitledTable,
  title: string,
  exceptId: string
): string | undefined {
  return db
    .select({id: table.id})
    .from(table)
    .where(
      and(
        eq(sql`fold_title(${table.title})`, sql`fold_title(${title})`),
        ne(table.id, exceptId)
      )
    )
    .get()?.id
}
