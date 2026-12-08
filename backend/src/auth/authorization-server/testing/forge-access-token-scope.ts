import {createHash} from 'node:crypto'
import BetterSqlite3 from 'better-sqlite3'

// The authorization server never issues a token without the `mcp` scope, so a
// test needing one forges it, as a store shared with another resource server
// might hold it.
export function forgeAccessTokenScope(
  databasePath: string,
  accessToken: string,
  scope: string
): void {
  const db = new BetterSqlite3(databasePath)
  try {
    db.prepare(
      `update oidc_models set payload = json_set(payload, '$.scope', ?)
       where model = 'AccessToken' and id = ?`
    ).run(scope, createHash('sha256').update(accessToken).digest('hex'))
  } finally {
    db.close()
  }
}
