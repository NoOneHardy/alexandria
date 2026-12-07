import {integer, sqliteTable, text} from 'drizzle-orm/sqlite-core'
import {accounts} from '../../accounts/index.ts'

export const webSessions = sqliteTable('web_sessions', {
  tokenHash: text('token_hash').primaryKey(),
  accountId: text('account_id')
    .notNull()
    .references(() => accounts.id, {onDelete: 'cascade'}),
  expiresAt: integer('expires_at', {mode: 'timestamp_ms'}).notNull()
})
