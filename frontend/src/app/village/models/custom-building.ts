import type {Building} from '@alexandria/common/building-schema'
import type {Object3D} from 'three'

export interface CustomBuilding {
  model: Object3D
  building: Building
}
