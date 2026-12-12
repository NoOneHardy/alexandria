import {cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import BetterSqlite3 from 'better-sqlite3'
import {drizzle} from 'drizzle-orm/better-sqlite3'
import {migrate} from 'drizzle-orm/better-sqlite3/migrator'
import {migrationsFolder} from '../migrations-folder.ts'

interface Journal {
  entries: {tag: string}[]
}

// Applies the migrations up to and including `lastTag`, so a test can put
// rows into the schema as it was before a later migration.
export function migrateUpTo(databasePath: string, lastTag: string): void {
  const folder = mkdtempSync(join(tmpdir(), 'alexandria-migrations-'))
  try {
    cpSync(migrationsFolder, folder, {recursive: true})
    const journalPath = join(folder, 'meta', '_journal.json')
    const journal = JSON.parse(readFileSync(journalPath, 'utf8')) as Journal
    const lastIndex = journal.entries.findIndex(({tag}) => tag === lastTag)
    if (lastIndex === -1) throw new Error(`No migration is tagged ${lastTag}`)
    journal.entries = journal.entries.slice(0, lastIndex + 1)
    writeFileSync(journalPath, JSON.stringify(journal))
    const db = drizzle(new BetterSqlite3(databasePath))
    try {
      migrate(db, {migrationsFolder: folder})
    } finally {
      db.$client.close()
    }
  } finally {
    rmSync(folder, {recursive: true, force: true})
  }
}
