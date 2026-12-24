import type {BuildingInstances} from './building-instances'
import type {CustomBuilding} from './custom-building'

export interface PlacedBuildings {
  instances: BuildingInstances[]
  customBuildings: CustomBuilding[]
}
