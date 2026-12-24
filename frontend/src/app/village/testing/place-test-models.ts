import type {Building} from '@alexandria/common/building-schema'
import {vi} from 'vitest'
import type {ReadModelFile} from '../models/read-model-file'
import type {createBuildings} from '../scene/create-buildings'
import {createTestBuildings} from './create-test-buildings'

// Returns once every model has loaded or failed to.
export async function placeTestModels(
  buildings: Building[],
  readModelFile: ReadModelFile
): Promise<ReturnType<typeof createBuildings>> {
  const villageBuildings = createTestBuildings({readModelFile})
  villageBuildings.place(buildings)
  await vi.waitUntil(() => !villageBuildings.awaitsSetModels())
  villageBuildings.group.updateMatrixWorld()
  return villageBuildings
}
