import {and, eq, lte, notExists, sql} from 'drizzle-orm'
import {alias} from 'drizzle-orm/sqlite-core'
import type {Database} from '../../db/database.ts'
import {loginStates, oidcModels, webSessions} from '../../db/schema.ts'

const abandonedClientAgeSeconds = 24 * 60 * 60
const storageCleanupIntervalMs = 60 * 60 * 1000

export interface StorageCleanupLog {
  info(details: object, message: string): void
  error(details: object, message: string): void
}

export function startStorageCleanup(
  db: Database,
  log: StorageCleanupLog
): () => void {
  const cleanUp = () => {
    const deleted = deleteExpiredAndAbandonedRows(db)
    if (Object.values(deleted).some((count) => count > 0)) {
      log.info(deleted, 'Deleted expired and abandoned rows from storage')
    }
  }
  cleanUp()
  const interval = setInterval(() => {
    try {
      cleanUp()
    } catch (error) {
      log.error(
        {err: error},
        'Could not delete expired and abandoned rows from storage'
      )
    }
  }, storageCleanupIntervalMs).unref()
  return () => {
    clearInterval(interval)
  }
}

interface DeletedRows {
  webSessions: number
  loginStates: number
  oidcModels: number
  abandonedClients: number
}

function deleteExpiredAndAbandonedRows(db: Database): DeletedRows {
  const now = new Date()
  const grants = alias(oidcModels, 'grants')
  const issuedBefore =
    Math.floor(now.getTime() / 1000) - abandonedClientAgeSeconds
  return db.transaction((tx) => ({
    webSessions: tx
      .delete(webSessions)
      .where(lte(webSessions.expiresAt, now))
      .run().changes,
    loginStates: tx
      .delete(loginStates)
      .where(lte(loginStates.expiresAt, now))
      .run().changes,
    oidcModels: tx
      .delete(oidcModels)
      .where(lte(oidcModels.expiresAt, now))
      .run().changes,
    abandonedClients: tx
      .delete(oidcModels)
      .where(
        and(
          eq(oidcModels.model, 'Client'),
          sql`json_extract(${oidcModels.payload}, '$.client_id_issued_at') <= ${issuedBefore}`,
          notExists(
            tx
              .select({id: grants.id})
              .from(grants)
              .where(
                and(
                  eq(grants.model, 'Grant'),
                  eq(grants.clientId, oidcModels.id)
                )
              )
          )
        )
      )
      .run().changes
  }))
}
