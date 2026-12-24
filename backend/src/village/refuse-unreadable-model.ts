import {Worker} from 'node:worker_threads'
import {z} from 'zod'
import {BuildingSetRefusedError} from './errors/building-set-refused.error.ts'
import type {BuildingSetsLog} from './models/building-sets-log.ts'

const TIME_LIMIT_SECONDS = 5
const MEMORY_LIMIT_MEBIBYTES = 256

const defectSchema = z.string().optional()

export async function refuseUnreadableModel(
  modelName: string,
  model: Buffer,
  log: BuildingSetsLog
): Promise<void> {
  const defect = await findDefect(model, log)
  if (defect !== undefined) {
    throw new BuildingSetRefusedError(`The ${modelName} model ${defect}`)
  }
}

// In a thread of its own, so that a model can't stop the backend.
async function findDefect(
  model: Buffer,
  log: BuildingSetsLog
): Promise<string | undefined> {
  const worker = new Worker(
    new URL('./describe-model-defect.worker.ts', import.meta.url),
    {
      workerData: model,
      resourceLimits: {maxOldGenerationSizeMb: MEMORY_LIMIT_MEBIBYTES}
    }
  )
  const {promise, resolve} = Promise.withResolvers<string | undefined>()
  const timeout = setTimeout(() => {
    resolve(
      `takes longer than ${String(TIME_LIMIT_SECONDS)} seconds to check; make it simpler`
    )
  }, TIME_LIMIT_SECONDS * 1000)
  worker.once('message', (defect) => {
    resolve(defectSchema.parse(defect))
  })
  // `exit` follows an error. The log tells a broken model from a thread that
  // can't start at all.
  worker.once('error', (error) => {
    log.error({err: error}, 'Checking a building model failed')
  })
  worker.once('exit', () => {
    resolve(
      'makes the glTF validator fail; it is broken, nested too deeply or too complex'
    )
  })
  try {
    return await promise
  } finally {
    clearTimeout(timeout)
    await worker.terminate()
  }
}
