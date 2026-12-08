import {integer, sqliteTable, text} from 'drizzle-orm/sqlite-core'

export const loginStates = sqliteTable('login_states', {
  state: text('state').primaryKey(),
  codeVerifier: text('code_verifier').notNull(),
  returnTo: text('return_to').notNull(),
  expiresAt: integer('expires_at', {mode: 'timestamp_ms'}).notNull()
})
