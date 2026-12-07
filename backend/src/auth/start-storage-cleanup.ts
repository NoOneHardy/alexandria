import {and, eq, lte, notExists, sql} from 'drizzle-orm'
import {alias} from 'drizzle-orm/sqlite-core'
import type {Database} from '../db/models/database.ts'
import {oidcModels} from './authorization-server/tables/oidc-models.table.ts'
import {loginStates} from './tables/login-states.table.ts'
import {webSessions} from './tables/web-sessions.table.ts'

const ABANDONED_CLIENT_AGE_SECONDS = 24 * 60 * 60
const STORAGE_CLEANUP_INTERVAL_MS = 60 * 60 * 1000

interface StorageCleanupLog {
  info(details: object, message: string): void
  error(details: object, message: string): void
}

export function startStorageCleanup(
  db: Database,
  log: StorageCleanupLog
): () => void {
  const cleanUp = () => {
    try {
      const deleted = deleteExpiredAndAbandonedRows(db)
      if (Object.values(deleted).some((count) => count > 0)) {
        log.info(deleted, 'Deleted expired and abandoned rows from storage')
      }
    } catch (error) {
      log.error(
        {err: error},
        'Could not delete expired and abandoned rows from storage'
      )
    }
  }
  cleanUp()
  const interval = setInterval(cleanUp, STORAGE_CLEANUP_INTERVAL_MS).unref()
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
    Math.floor(now.getTime() / 1000) - ABANDONED_CLIENT_AGE_SECONDS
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
