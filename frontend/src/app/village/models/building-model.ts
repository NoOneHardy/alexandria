import type {BufferGeometry} from 'three'
import type {MaterialSlot} from './material-slot'

export type BuildingModel = ReadonlyMap<MaterialSlot, BufferGeometry>
