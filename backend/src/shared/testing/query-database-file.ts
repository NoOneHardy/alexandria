import {openClient} from '../../db/open-client.ts'

// Returns the rows a reading statement finds, and none for a writing one.
export function queryDatabaseFile(
  databasePath: string,
  query: string,
  ...parameters: unknown[]
): unknown[] {
  const client = openClient(databasePath)
  try {
    const statement = client.prepare(query)
    if (statement.reader) return statement.all(...parameters)
    statement.run(...parameters)
    return []
  } finally {
    client.close()
  }
}
