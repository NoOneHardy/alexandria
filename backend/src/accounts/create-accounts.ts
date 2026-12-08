import {randomUUID} from 'node:crypto'
import {and, eq} from 'drizzle-orm'
import type {Database} from '../db/models/database.ts'
import type {Account} from './models/account.ts'
import type {Accounts} from './models/accounts.ts'
import {accounts} from './tables/accounts.table.ts'

export function createAccounts(db: Database): Accounts {
  function findAccount(id: string): Account | undefined {
    return db.select().from(accounts).where(eq(accounts.id, id)).get()
  }

  return {
    recordLogin(identity) {
      const name = identity.name?.trim() ?? ''
      const details = {
        displayName: name === '' ? identity.login : name,
        avatarUrl: identity.avatarUrl
      }
      const existing = db
        .select()
        .from(accounts)
        .where(
          and(
            eq(accounts.provider, identity.provider),
            eq(accounts.subject, identity.subject)
          )
        )
        .get()
      if (existing !== undefined) {
        db.update(accounts)
          .set(details)
          .where(eq(accounts.id, existing.id))
          .run()
        return {...existing, ...details}
      }
      const account = {
        id: randomUUID(),
        provider: identity.provider,
        subject: identity.subject,
        ...details
      }
      db.insert(accounts).values(account).run()
      return account
    },
    findAccount,
    getCurrentAccount(actor) {
      const account = findAccount(actor.accountId)
      if (account === undefined) {
        throw new Error(`The actor's Account ${actor.accountId} is gone`)
      }
      return account
    }
  }
}
