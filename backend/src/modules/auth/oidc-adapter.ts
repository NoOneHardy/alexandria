import {and, eq, gt, isNull, or, type SQL} from 'drizzle-orm'
import type {Adapter, AdapterPayload} from 'oidc-provider'
import type {Database} from '../../db/database.ts'
import {oidcModels} from '../../db/schema.ts'

/** Stores one `oidc-provider` model (Client, Grant, AccessToken, …) in SQLite. */
export function createOidcAdapter(db: Database, model: string): Adapter {
  function findWhere(condition: SQL): AdapterPayload | undefined {
    const row = db
      .select()
      .from(oidcModels)
      .where(
        and(
          eq(oidcModels.model, model),
          condition,
          or(
            isNull(oidcModels.expiresAt),
            gt(oidcModels.expiresAt, new Date()),
          ),
        ),
      )
      .get()
    if (row === undefined) {
      return undefined
    }
    // oidc-provider detects a reused refresh token or code by `consumed`.
    return row.consumedAt === null
      ? row.payload
      : {...row.payload, consumed: Math.floor(row.consumedAt.getTime() / 1000)}
  }

  return {
    upsert(id, payload, expiresIn) {
      const row = {
        payload,
        grantId: stringField(payload, 'grantId'),
        uid: stringField(payload, 'uid'),
        clientId: stringField(payload, 'clientId'),
        accountId: stringField(payload, 'accountId'),
        expiresAt:
          expiresIn === undefined
            ? null
            : new Date(Date.now() + expiresIn * 1000),
      }
      db.insert(oidcModels)
        .values({model, id, ...row})
        .onConflictDoUpdate({
          target: [oidcModels.model, oidcModels.id],
          set: row,
        })
        .run()
      return Promise.resolve()
    },

    find(id) {
      return Promise.resolve(findWhere(eq(oidcModels.id, id)))
    },

    findByUid(uid) {
      return Promise.resolve(findWhere(eq(oidcModels.uid, uid)))
    },

    findByUserCode() {
      return Promise.resolve(undefined)
    },

    consume(id) {
      const {changes} = db
        .update(oidcModels)
        .set({consumedAt: new Date()})
        .where(
          and(
            eq(oidcModels.model, model),
            eq(oidcModels.id, id),
            isNull(oidcModels.consumedAt),
          ),
        )
        .run()
      return changes === 1
        ? Promise.resolve()
        : Promise.reject(new Error(`${model} ${id} was already consumed`))
    },

    destroy(id) {
      db.delete(oidcModels)
        .where(and(eq(oidcModels.model, model), eq(oidcModels.id, id)))
        .run()
      return Promise.resolve()
    },

    revokeByGrantId(grantId) {
      db.delete(oidcModels)
        .where(
          and(eq(oidcModels.model, model), eq(oidcModels.grantId, grantId)),
        )
        .run()
      return Promise.resolve()
    },
  }
}

function stringField(payload: AdapterPayload, key: string): string | null {
  const value: unknown = (payload as Record<string, unknown>)[key]
  return typeof value === 'string' ? value : null
}
