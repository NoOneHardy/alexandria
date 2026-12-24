import {randomUUID} from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import {join} from 'node:path'
import {buildingSetChangeSchema} from '@alexandria/common/building-set-change-schema'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {eq} from 'drizzle-orm'
import {z} from 'zod'
import type {Database} from '../db/models/database.ts'
import type {Ideas} from '../ideas/index.ts'
import {createQueue} from './create-queue.ts'
import {BuildingSetNotAllowedError} from './errors/building-set-not-allowed.error.ts'
import {BuildingSetNotStoredError} from './errors/building-set-not-stored.error.ts'
import {BuildingSetsBusyError} from './errors/building-sets-busy.error.ts'
import type {BuildingModels} from './models/building-models.ts'
import type {BuildingSetsLog} from './models/building-sets-log.ts'
import type {BuildingSets} from './models/building-sets.ts'
import {readBuildingModels} from './read-building-models.ts'
import {refuseUnreadableModels} from './refuse-unreadable-models.ts'
import {customBuildingSets} from './tables/custom-building-sets.table.ts'

const {attached, replaced} = buildingSetChangeSchema.enum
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
      for (const [stage, model] of Object.entries(models)) {
        writeFileSync(join(directory, `${stage}.glb`), model, {flush: true})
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
          const set = {setId, agentName: actor.agent.name}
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
    find(ideaId) {
      ideas.get(ideaId)
      const row = findRow(ideaId)
      return row === undefined ? null : {agentName: row.agentName}
    }
  }
}
