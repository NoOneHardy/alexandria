import {type Column, or, type SQL, sql} from 'drizzle-orm'

export function buildSearchCondition(
  columns: Column[],
  search: string | undefined
): SQL | undefined {
  if (search === undefined || search === '') return undefined
  return or(
    ...columns.map(
      (column) => sql`instr(lower(${column}), lower(${search})) > 0`
    )
  )
}
