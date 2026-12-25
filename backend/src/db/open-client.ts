import {foldTitle} from '@alexandria/common/fold-title'
import BetterSqlite3 from 'better-sqlite3'

// SQLite's own `lower` knows only the letters A to Z. The indexes on Titles use
// `fold_title`, so a connection without it can't write to their tables.
export function openClient(path: string): BetterSqlite3.Database {
  const client = new BetterSqlite3(path)
  client.function('fold_title', {deterministic: true}, (title) =>
    foldTitle(String(title))
  )
  return client
}
