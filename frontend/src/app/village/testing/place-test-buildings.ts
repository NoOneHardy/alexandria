import type {Building} from '@alexandria/common/building-schema'
import {Color} from 'three'
import type {BuildingInstances} from '../models/building-instances'
import {createBuildings} from '../scene/create-buildings'

export function placeTestBuildings(buildings: Building[]): BuildingInstances[] {
  const villageBuildings = createBuildings(() => new Color())
  villageBuildings.place(buildings)
  villageBuildings.group.updateMatrixWorld()
  return villageBuildings.getPlacedBuildings()
}
