import {randomUUID} from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {buildingSetChangeSchema} from '@alexandria/common/building-set-change-schema'
import {encodedBuildingModelsSchema} from '@alexandria/common/encoded-building-models-schema'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {eq} from 'drizzle-orm'
import {z} from 'zod'
import type {Database} from '../db/models/database.ts'
import type {Ideas} from '../ideas/index.ts'
import {checkStoredSets} from './check-stored-sets.ts'
import {createQueue} from './create-queue.ts'
import {BuildingModelNotFoundError} from './errors/building-model-not-found.error.ts'
import {BuildingSetNotAllowedError} from './errors/building-set-not-allowed.error.ts'
import {BuildingSetNotFoundError} from './errors/building-set-not-found.error.ts'
import {BuildingSetNotStoredError} from './errors/building-set-not-stored.error.ts'
import {BuildingSetsBusyError} from './errors/building-sets-busy.error.ts'
import {hashBuildingModels} from './hash-building-models.ts'
import {locateModelFile} from './locate-model-file.ts'
import type {BuildingModels} from './models/building-models.ts'
import type {BuildingSetsLog} from './models/building-sets-log.ts'
import type {BuildingSets} from './models/building-sets.ts'
import {readBuildingModels} from './read-building-models.ts'
import {refuseUnreadableModels} from './refuse-unreadable-models.ts'
import {customBuildingSets} from './tables/custom-building-sets.table.ts'

const modelStages = encodedBuildingModelsSchema.keyof().options
const {attached, replaced, removed} = buildingSetChangeSchema.enum
const {other} = ideaTypeSchema.enum
const directoryNameSchema = z.uuid()
const MAX_WAITING_SETS = 3

interface BuildingSetsOptions {
  db: Database
  ideas: Ideas
  /** Holds one directory per Idea, and in it one per set. */
  path: string
  log: BuildingSetsLog
}

export function createBuildingSets({
  db,
  ideas,
  path,
  log
}: BuildingSetsOptions): BuildingSets {
  // Checking a model may take a whole core and much memory.
  const checkInTurn = createQueue(
    MAX_WAITING_SETS,
    () => new BuildingSetsBusyError()
  )

  function findRow(ideaId: string) {
    return db
      .select()
      .from(customBuildingSets)
      .where(eq(customBuildingSets.ideaId, ideaId))
      .get()
  }

  function writeModels(
    ideaId: string,
    setId: string,
    models: BuildingModels
  ): void {
    const directory = join(path, ideaId, setId)
    try {
      mkdirSync(directory, {recursive: true})
      for (const stage of modelStages) {
        writeFileSync(locateModelFile(directory, stage), models[stage], {
          flush: true
        })
      }
    } catch (error) {
      log.error(
        {err: error, ideaId},
        'Could not write the files of a Custom Building Set'
      )
      // The error itself names paths on the server.
      throw new BuildingSetNotStoredError(error)
    }
  }

  // The database says which set an Idea has, so files are only ever deleted by
  // comparing them with what it holds now. What a failure leaves behind goes
  // at the next change or start.
  function deleteUnusedFiles(ideaId: string): void {
    const ideaDirectory = join(path, ideaId)
    try {
      const current = findRow(ideaId)
      if (current === undefined) {
        rmSync(ideaDirectory, {recursive: true, force: true})
        return
      }
      if (!existsSync(ideaDirectory)) return
      for (const setId of readdirSync(ideaDirectory)) {
        if (setId === current.setId) continue
        rmSync(join(ideaDirectory, setId), {recursive: true, force: true})
      }
    } catch (error) {
      log.error(
        {err: error, ideaId},
        'Could not delete the unused files of a Custom Building Set'
      )
    }
  }

  // The operator may have pointed the setting at a directory that holds more,
  // so only directories named like an Idea's are touched.
  function deleteLeftoverFiles(): void {
    if (!existsSync(path)) return
    readdirSync(path)
      .filter((name) => directoryNameSchema.safeParse(name).success)
      .forEach(deleteUnusedFiles)
  }

  deleteLeftoverFiles()
  ideas.subscribe({afterDeletion: deleteUnusedFiles})
  const checking = new AbortController()
  void checkStoredSets({db, path, log, signal: checking.signal})

  // Few enough sets for one person's Ideas to look through them all.
  function locateModel(modelHash: string): string | undefined {
    for (const {ideaId, setId, modelHashes} of db
      .select()
      .from(customBuildingSets)
      .all()) {
      const stage = modelStages.find(
        (candidate) => modelHashes?.[candidate] === modelHash
      )
      if (stage !== undefined) {
        return locateModelFile(join(path, ideaId, setId), stage)
      }
    }
    return undefined
  }

  return {
    async attach(actor, {ideaId, version, ...encodedModels}) {
      // Also keeps an id that is no Idea's out of the paths below.
      ideas.get(ideaId)
      const models = readBuildingModels(encodedModels)
      await checkInTurn(() => refuseUnreadableModels(models, log))
      const setId = randomUUID()
      try {
        return db.transaction(() => {
          const idea = ideas.recordBuildingSetChange(actor, {
            ideaId,
            version,
            change: findRow(ideaId) === undefined ? attached : replaced
          })
          if (idea.ideaType === other) {
            throw new BuildingSetNotAllowedError(ideaId)
          }
          writeModels(ideaId, setId, models)
          const set = {
            setId,
            agentName: actor.agent.name,
            modelHashes: hashBuildingModels(models)
          }
          db.insert(customBuildingSets)
            .values({ideaId, ...set})
            .onConflictDoUpdate({target: customBuildingSets.ideaId, set})
            .run()
          return idea
        })
      } finally {
        deleteUnusedFiles(ideaId)
      }
    },
    remove(actor, {ideaId, version}) {
      const idea = db.transaction(() => {
        const changed = ideas.recordBuildingSetChange(actor, {
          ideaId,
          version,
          change: removed
        })
        const {changes} = db
          .delete(customBuildingSets)
          .where(eq(customBuildingSets.ideaId, ideaId))
          .run()
        if (changes === 0) throw new BuildingSetNotFoundError(ideaId)
        return changed
      })
      deleteUnusedFiles(ideaId)
      return idea
    },
    find(ideaId) {
      ideas.get(ideaId)
      const row = findRow(ideaId)
      return row === undefined ? null : {agentName: row.agentName}
    },
    listModelHashes() {
      return new Map(
        db
          .select()
          .from(customBuildingSets)
          .all()
          .flatMap(({ideaId, modelHashes}) =>
            modelHashes === null ? [] : [[ideaId, modelHashes]]
          )
      )
    },
    async readModel(modelHash) {
      const file = locateModel(modelHash)
      if (file === undefined) throw new BuildingModelNotFoundError(modelHash)
      try {
        return await readFile(file)
      } catch (error) {
        // Replaced or removed since the look-up, or lost on the disk.
        if (isMissingFile(error)) {
          throw new BuildingModelNotFoundError(modelHash)
        }
        throw error
      }
    },
    stopChecking() {
      checking.abort()
    }
  }
}

function isMissingFile(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT'
}
