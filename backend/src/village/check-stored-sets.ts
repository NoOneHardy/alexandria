import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {and, eq, isNull} from 'drizzle-orm'
import type {Database} from '../db/models/database.ts'
import {hashBuildingModels} from './hash-building-models.ts'
import {locateModelFile} from './locate-model-file.ts'
import type {BuildingModels} from './models/building-models.ts'
import type {BuildingSetsLog} from './models/building-sets-log.ts'
import {refuseUnreadableModels} from './refuse-unreadable-models.ts'
import {customBuildingSets} from './tables/custom-building-sets.table.ts'

interface StoredSetsOptions {
  db: Database
  path: string
  log: BuildingSetsLog
  signal: AbortSignal
}

// Lets the Village show the sets that were stored before today's limits, if
// they keep to them. One that doesn't is checked again at every start.
export async function checkStoredSets({
  db,
  path,
  log,
  signal
}: StoredSetsOptions): Promise<void> {
  const uncheckedSets = db
    .select()
    .from(customBuildingSets)
    .where(isNull(customBuildingSets.modelHashes))
    .all()
  for (const {ideaId, setId} of uncheckedSets) {
    try {
      const models = await readStoredModels(join(path, ideaId, setId))
      signal.throwIfAborted()
      await refuseUnreadableModels(models, log)
      signal.throwIfAborted()
      // The set may have been replaced or removed meanwhile.
      db.update(customBuildingSets)
        .set({modelHashes: hashBuildingModels(models)})
        .where(
          and(
            eq(customBuildingSets.ideaId, ideaId),
            eq(customBuildingSets.setId, setId)
          )
        )
        .run()
    } catch (error) {
      if (signal.aborted) return
      log.warn(
        {err: error, ideaId},
        'The Village shows default forms in place of a stored Custom Building Set'
      )
    }
  }
}

async function readStoredModels(setDirectory: string): Promise<BuildingModels> {
  return {
    shaped: await readFile(locateModelFile(setDirectory, 'shaped')),
    ready: await readFile(locateModelFile(setDirectory, 'ready')),
    graduated: await readFile(locateModelFile(setDirectory, 'graduated'))
  }
}
