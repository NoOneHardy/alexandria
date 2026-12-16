import BetterSqlite3 from 'better-sqlite3'

// Returns the rows a reading statement finds, and none for a writing one.
export function queryDatabaseFile(
  databasePath: string,
  query: string,
  ...parameters: unknown[]
): unknown[] {
  const client = new BetterSqlite3(databasePath)
  try {
    const statement = client.prepare(query)
    if (statement.reader) return statement.all(...parameters)
    statement.run(...parameters)
    return []
  } finally {
    client.close()
  }
}
