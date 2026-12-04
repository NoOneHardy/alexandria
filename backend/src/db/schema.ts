import {integer, sqliteTable, text, uniqueIndex} from 'drizzle-orm/sqlite-core'

export const accounts = sqliteTable(
  'accounts',
  {
    id: text('id').primaryKey(),
    provider: text('provider').notNull(),
    subject: text('subject').notNull(),
    displayName: text('display_name').notNull(),
    avatarUrl: text('avatar_url'),
  },
  (table) => [
    uniqueIndex('accounts_provider_subject_unique').on(
      table.provider,
      table.subject,
    ),
  ],
)

export const webSessions = sqliteTable('web_sessions', {
  tokenHash: text('token_hash').primaryKey(),
  accountId: text('account_id')
    .notNull()
    .references(() => accounts.id, {onDelete: 'cascade'}),
  expiresAt: integer('expires_at', {mode: 'timestamp_ms'}).notNull(),
})

export const loginStates = sqliteTable('login_states', {
  state: text('state').primaryKey(),
  returnTo: text('return_to').notNull(),
  expiresAt: integer('expires_at', {mode: 'timestamp_ms'}).notNull(),
})
