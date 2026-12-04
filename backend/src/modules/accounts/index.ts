import {randomUUID} from 'node:crypto'
import {and, eq} from 'drizzle-orm'
import type {Actor} from '../../actor.ts'
import type {Database} from '../../db/database.ts'
import {accounts} from '../../db/schema.ts'

export interface Account {
  id: string
  provider: string
  subject: string
  displayName: string
  avatarUrl: string | null
}

/** Who the upstream provider says logged in. */
export interface UpstreamIdentity {
  provider: string
  subject: string
  login: string
  name: string | null
  avatarUrl: string | null
}

export interface Accounts {
  /**
   * Stores the Account for an identity that is allowed in, creating it on its
   * first login and refreshing its display name and avatar on every later one.
   */
  recordLogin(identity: UpstreamIdentity): Account
  findAccount(id: string): Account | undefined
  currentAccount(actor: Actor): Account
}

export function createAccounts(db: Database): Accounts {
  function findAccount(id: string): Account | undefined {
    return db.select().from(accounts).where(eq(accounts.id, id)).get()
  }

  return {
    recordLogin(identity) {
      const name = identity.name?.trim() ?? ''
      const details = {
        displayName: name === '' ? identity.login : name,
        avatarUrl: identity.avatarUrl,
      }
      const existing = db
        .select()
        .from(accounts)
        .where(
          and(
            eq(accounts.provider, identity.provider),
            eq(accounts.subject, identity.subject),
          ),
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
        ...details,
      }
      db.insert(accounts).values(account).run()
      return account
    },
    findAccount,
    currentAccount(actor) {
      const account = findAccount(actor.accountId)
      if (account === undefined) {
        throw new Error(`The actor's Account ${actor.accountId} is gone`)
      }
      return account
    },
  }
}
