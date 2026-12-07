import {sqliteTable, text, uniqueIndex} from 'drizzle-orm/sqlite-core'

export const accounts = sqliteTable(
  'accounts',
  {
    id: text('id').primaryKey(),
    provider: text('provider').notNull(),
    subject: text('subject').notNull(),
    displayName: text('display_name').notNull(),
    avatarUrl: text('avatar_url')
  },
  (table) => [
    uniqueIndex('accounts_provider_subject_unique').on(
      table.provider,
      table.subject
    )
  ]
)
