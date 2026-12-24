import type {Building} from '@alexandria/common/building-schema'
import type {PlacedBuildings} from '../models/placed-buildings'
import {createTestBuildings} from './create-test-buildings'

export function placeTestBuildings(buildings: Building[]): PlacedBuildings {
  const villageBuildings = createTestBuildings()
  villageBuildings.place(buildings)
  villageBuildings.group.updateMatrixWorld()
  return villageBuildings.getPlacedBuildings()
}
