import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

// For a test that reads or writes the database beside the app, which an
// in-memory database doesn't allow.
export function makeDatabaseFile(): {databasePath: string; remove(): void} {
  const directory = mkdtempSync(join(tmpdir(), 'alexandria-'))
  return {
    databasePath: join(directory, 'alexandria.db'),
    remove() {
      rmSync(directory, {recursive: true, force: true})
    }
  }
}
