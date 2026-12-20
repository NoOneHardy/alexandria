import {and, eq, gt, isNull, or, type SQL} from 'drizzle-orm'
import {errors, type Adapter, type AdapterPayload} from 'oidc-provider'
import type {Database} from '../../db/models/database.ts'
import {hashToken} from '../hash-token.ts'
import {oidcModels} from './tables/oidc-models.table.ts'

// The id of these models is the code or token the client holds.
const tokenModels = new Set([
  'AccessToken',
  'AuthorizationCode',
  'RefreshToken'
])

export function createOidcAdapter(db: Database, model: string): Adapter {
  const isTokenModel = tokenModels.has(model)
  const buildStoredId = (id: string) => (isTokenModel ? hashToken(id) : id)

  function findWhere(condition: SQL): AdapterPayload | undefined {
    const row = db
      .select()
      .from(oidcModels)
      .where(
        and(
          eq(oidcModels.model, model),
          condition,
          or(isNull(oidcModels.expiresAt), gt(oidcModels.expiresAt, new Date()))
        )
      )
      .get()
    if (row === undefined) return undefined
    // oidc-provider detects a reused refresh token or code by `consumed`.
    return row.consumedAt === null
      ? row.payload
      : {...row.payload, consumed: Math.floor(row.consumedAt.getTime() / 1000)}
  }

  function revokeGrantOf(id: string) {
    const grantId = db
      .select({grantId: oidcModels.grantId})
      .from(oidcModels)
      .where(
        and(eq(oidcModels.model, model), eq(oidcModels.id, buildStoredId(id)))
      )
      .get()?.grantId
    if (grantId == null) return
    db.delete(oidcModels)
      .where(
        or(
          eq(oidcModels.grantId, grantId),
          and(eq(oidcModels.model, 'Grant'), eq(oidcModels.id, grantId))
        )
      )
      .run()
  }

  return {
    upsert(id, payload, expiresIn) {
      const row = {
        payload: isTokenModel ? omitJti(payload) : payload,
        grantId: readStringField(payload, 'grantId'),
        uid: readStringField(payload, 'uid'),
        clientId: readStringField(payload, 'clientId'),
        accountId: readStringField(payload, 'accountId'),
        expiresAt:
          expiresIn === undefined
            ? null
            : new Date(Date.now() + expiresIn * 1000)
      }
      db.insert(oidcModels)
        .values({model, id: buildStoredId(id), ...row})
        .onConflictDoUpdate({
          target: [oidcModels.model, oidcModels.id],
          set: row
        })
        .run()
      return Promise.resolve()
    },

    find(id) {
      const payload = findWhere(eq(oidcModels.id, buildStoredId(id)))
      return Promise.resolve(
        isTokenModel && payload !== undefined ? {...payload, jti: id} : payload
      )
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
            eq(oidcModels.id, buildStoredId(id)),
            isNull(oidcModels.consumedAt)
          )
        )
        .run()
      if (changes === 1) return Promise.resolve()
      // oidc-provider revokes the grant when it reads a consumed token, but a
      // concurrent request can consume it between that read and this call.
      revokeGrantOf(id)
      return Promise.reject(new errors.InvalidGrant(`${model} already used`))
    },

    destroy(id) {
      db.delete(oidcModels)
        .where(
          and(eq(oidcModels.model, model), eq(oidcModels.id, buildStoredId(id)))
        )
        .run()
      return Promise.resolve()
    },

    revokeByGrantId(grantId) {
      db.delete(oidcModels)
        .where(
          and(eq(oidcModels.model, model), eq(oidcModels.grantId, grantId))
        )
        .run()
      return Promise.resolve()
    }
  }
}

function omitJti(payload: AdapterPayload): AdapterPayload {
  const stored = {...payload}
  delete stored.jti
  return stored
}

function readStringField(
  payload: AdapterPayload,
  key: 'grantId' | 'uid' | 'clientId' | 'accountId'
): string | null {
  const value: unknown = payload[key]
  return typeof value === 'string' ? value : null
}
