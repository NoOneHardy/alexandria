import type {Building} from '@alexandria/common/building-schema'
import type {InstancedMesh} from 'three'

// One instance of the mesh per Building, in the same order.
export interface BuildingInstances {
  mesh: InstancedMesh
  buildings: Building[]
}
