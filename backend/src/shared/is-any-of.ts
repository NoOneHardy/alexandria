import {inArray, type SQL, sql} from 'drizzle-orm'
import type {SQLiteColumn} from 'drizzle-orm/sqlite-core'

// Binds the ids as one JSON text: SQLite limits the variables of a statement,
// and `inArray` over a list takes one per id.
export function isAnyOf(column: SQLiteColumn, ids: string[]): SQL {
  return inArray(
    column,
    sql`(select value from json_each(${JSON.stringify(ids)}))`
  )
}
