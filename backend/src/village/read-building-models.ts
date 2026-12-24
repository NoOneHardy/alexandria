import {
  type EncodedBuildingModels,
  encodedBuildingModelsSchema
} from '@alexandria/common/encoded-building-models-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import {BUILDING_MODEL_MAX_BYTES} from './building-model-max-bytes.ts'
import {BUILDING_SET_MAX_BYTES} from './building-set-max-bytes.ts'
import {BuildingSetRefusedError} from './errors/building-set-refused.error.ts'
import {formatMebibytes} from './format-mebibytes.ts'
import type {BuildingModels} from './models/building-models.ts'
import {refuseUnreadableModel} from './refuse-unreadable-model.ts'

const modelStages = encodedBuildingModelsSchema.keyof().options

export async function readBuildingModels({
  shaped,
  ready,
  graduated
}: EncodedBuildingModels): Promise<BuildingModels> {
  const models = {
    shaped: Buffer.from(shaped, 'base64'),
    ready: Buffer.from(ready, 'base64'),
    graduated: Buffer.from(graduated, 'base64')
  }
  refuseOversize(models)
  for (const stage of modelStages) {
    await refuseUnreadableModel(STAGE_LABELS[stage], models[stage])
  }
  return models
}

function refuseOversize(models: BuildingModels): void {
  for (const stage of modelStages) {
    const {length} = models[stage]
    if (length > BUILDING_MODEL_MAX_BYTES) {
      throw new BuildingSetRefusedError(
        `The ${STAGE_LABELS[stage]} model has ${String(length)} bytes, but a model may have at most ${describeLimit(BUILDING_MODEL_MAX_BYTES)}`
      )
    }
  }
  const setLength = modelStages.reduce(
    (total, stage) => total + models[stage].length,
    0
  )
  if (setLength > BUILDING_SET_MAX_BYTES) {
    throw new BuildingSetRefusedError(
      `The set has ${String(setLength)} bytes, but its three models together may have at most ${describeLimit(BUILDING_SET_MAX_BYTES)}`
    )
  }
}

function describeLimit(bytes: number): string {
  return `${String(bytes)} (${formatMebibytes(bytes)})`
}
