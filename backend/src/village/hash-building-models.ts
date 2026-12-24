import {createHash} from 'node:crypto'
import type {BuildingModelHashes} from './models/building-model-hashes.ts'
import type {BuildingModels} from './models/building-models.ts'

export function hashBuildingModels({
  shaped,
  ready,
  graduated
}: BuildingModels): BuildingModelHashes {
  return {
    shaped: hashModel(shaped),
    ready: hashModel(ready),
    graduated: hashModel(graduated)
  }
}

function hashModel(model: Buffer): string {
  return createHash('sha256').update(model).digest('hex')
}
