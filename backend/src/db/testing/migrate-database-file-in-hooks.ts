import {afterEach, beforeEach} from 'vitest'
import {makeDatabaseFile} from '../../shared/testing/make-database-file.ts'
import {queryDatabaseFile} from '../../shared/testing/query-database-file.ts'
import {migrateUpTo} from './migrate-up-to.ts'

interface MigratedDatabaseFile {
  readonly databasePath: string
  query(statement: string, ...parameters: unknown[]): unknown[]
}

// Gives every test a database file of its own, with the schema as it was
// right after the migration tagged lastTag.
export function migrateDatabaseFileInHooks(
  lastTag: string
): MigratedDatabaseFile {
  let databaseFile: ReturnType<typeof makeDatabaseFile> | undefined

  beforeEach(() => {
    databaseFile = makeDatabaseFile()
    migrateUpTo(databaseFile.databasePath, lastTag)
  })
  afterEach(() => {
    databaseFile?.remove()
    databaseFile = undefined
  })

  function readDatabasePath(): string {
    if (databaseFile === undefined) {
      throw new Error('The database file exists only inside a test')
    }
    return databaseFile.databasePath
  }
  return {
    get databasePath() {
      return readDatabasePath()
    },
    query(statement, ...parameters) {
      return queryDatabaseFile(readDatabasePath(), statement, ...parameters)
    }
  }
}
