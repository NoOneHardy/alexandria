import type {VillageCell} from './models/village-cell.ts'

export function listCellsBeside({x, z}: VillageCell): VillageCell[] {
  return [
    {x: x + 1, z},
    {x: x - 1, z},
    {x, z: z + 1},
    {x, z: z - 1}
  ]
}
