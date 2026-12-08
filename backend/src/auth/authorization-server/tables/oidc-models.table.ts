import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text
} from 'drizzle-orm/sqlite-core'

// `oidc-provider` hands over each model as an opaque payload; the fields it
// looks models up by are copied out of it into indexed columns.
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
    consumedAt: integer('consumed_at', {mode: 'timestamp_ms'})
  },
  (table) => [
    primaryKey({columns: [table.model, table.id]}),
    index('oidc_models_grant_id_index').on(table.grantId),
    index('oidc_models_uid_index').on(table.uid),
    index('oidc_models_client_account_index').on(
      table.model,
      table.clientId,
      table.accountId
    ),
    index('oidc_models_expires_at_index').on(table.expiresAt)
  ]
)
