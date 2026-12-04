import {fileURLToPath} from 'node:url'
import BetterSqlite3 from 'better-sqlite3'
import {drizzle, type BetterSQLite3Database} from 'drizzle-orm/better-sqlite3'
import {migrate} from 'drizzle-orm/better-sqlite3/migrator'
import * as schema from './schema.ts'

export type Database = BetterSQLite3Database<typeof schema> & {
  $client: BetterSqlite3.Database
}

export class MigrationFailedError extends Error {
  override name = 'MigrationFailedError'
}

const migrationsFolder = fileURLToPath(
  new URL('../../drizzle', import.meta.url),
)

/**
 * Applies every pending migration before returning.
 *
 * @throws {MigrationFailedError} when a migration fails; none of the pending
 * migrations is applied.
 */
export function openDatabase(path: string): Database {
  const db = drizzle(new BetterSqlite3(path), {schema})
  try {
    migrate(db, {migrationsFolder})
  } catch (error) {
    db.$client.close()
    throw new MigrationFailedError(
      `Could not apply database migrations to ${path}: ${rootCauseMessage(error)}`,
      {cause: error},
    )
  }
  // Foreign keys stay off while migrating, so SQLite table rebuilds in
  // migrations don't cascade.
  db.$client.pragma('foreign_keys = ON')
  db.$client.pragma('journal_mode = WAL')
  return db
}

function rootCauseMessage(error: unknown): string {
  if (!(error instanceof Error)) {
    return String(error)
  }
  return error.cause === undefined
    ? error.message
    : rootCauseMessage(error.cause)
}
