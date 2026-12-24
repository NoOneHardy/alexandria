import type {Building} from '@alexandria/common/building-schema'
import type {BuildingInstances} from '../models/building-instances'

// The active Building must be of the same variant as the Shelved ones, so that
// they share every mesh but the vines and boards.
export function listOvergrowth(
  placed: BuildingInstances[],
  activeBuilding: Building
): BuildingInstances[] {
  return placed.filter(({buildings}) => !buildings.includes(activeBuilding))
}
