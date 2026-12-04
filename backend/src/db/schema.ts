import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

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

/**
 * Everything `oidc-provider` stores (clients, grants, tokens, interactions and
 * its own sessions): one row per model instance with the payload as JSON, and
 * the fields it is looked up by copied into columns.
 */
export const oidcModels = sqliteTable(
  'oidc_models',
  {
    model: text('model').notNull(),
    id: text('id').notNull(),
    payload: text('payload', {mode: 'json'})
      .notNull()
      .$type<Record<string, unknown>>(),
    grantId: text('grant_id'),
    uid: text('uid'),
    clientId: text('client_id'),
    accountId: text('account_id'),
    expiresAt: integer('expires_at', {mode: 'timestamp_ms'}),
    consumedAt: integer('consumed_at', {mode: 'timestamp_ms'}),
  },
  (table) => [
    primaryKey({columns: [table.model, table.id]}),
    index('oidc_models_grant_id_index').on(table.grantId),
    index('oidc_models_uid_index').on(table.uid),
    index('oidc_models_client_account_index').on(
      table.model,
      table.clientId,
      table.accountId,
    ),
    index('oidc_models_expires_at_index').on(table.expiresAt),
  ],
)
