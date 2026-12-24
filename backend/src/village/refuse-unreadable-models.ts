import {encodedBuildingModelsSchema} from '@alexandria/common/encoded-building-models-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import type {BuildingModels} from './models/building-models.ts'
import type {BuildingSetsLog} from './models/building-sets-log.ts'
import {refuseUnreadableModel} from './refuse-unreadable-model.ts'

export async function refuseUnreadableModels(
  models: BuildingModels,
  log: BuildingSetsLog
): Promise<void> {
  for (const stage of encodedBuildingModelsSchema.keyof().options) {
    await refuseUnreadableModel(STAGE_LABELS[stage], models[stage], log)
  }
}
