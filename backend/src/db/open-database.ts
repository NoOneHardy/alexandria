import {fileURLToPath} from 'node:url'
import BetterSqlite3 from 'better-sqlite3'
import {drizzle} from 'drizzle-orm/better-sqlite3'
import {migrate} from 'drizzle-orm/better-sqlite3/migrator'
import {MigrationFailedError} from './errors/migration-failed.error.ts'
import type {Database} from './models/database.ts'

const migrationsFolder = fileURLToPath(
  new URL('../../drizzle', import.meta.url)
)

export function openDatabase(path: string): Database {
  const db = drizzle(new BetterSqlite3(path))
  // better-sqlite3 turns foreign keys on, and the migrator runs inside a
  // transaction, where the pragma has no effect. Turn them off before it, so
  // SQLite table rebuilds in migrations don't cascade.
  db.$client.pragma('foreign_keys = OFF')
  try {
    migrate(db, {migrationsFolder})
  } catch (error) {
    db.$client.close()
    throw new MigrationFailedError(
      `Could not apply database migrations to ${path}: ${findRootCauseMessage(error)}`,
      {cause: error}
    )
  }
  db.$client.pragma('foreign_keys = ON')
  db.$client.pragma('journal_mode = WAL')
  return db
}

function findRootCauseMessage(error: unknown): string {
  if (!(error instanceof Error)) return String(error)
  return error.cause === undefined
    ? error.message
    : findRootCauseMessage(error.cause)
}
