import type {VillagePosition} from '@alexandria/common/village-position-schema'
import {findSpiralCell} from './find-spiral-cell.ts'
import {placeCell} from './place-cell.ts'

export function findMiddle(locations: number[]): VillagePosition {
  const positions = locations.map((location) =>
    placeCell(findSpiralCell(location))
  )
  const average = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length
  return {
    x: average(positions.map(({x}) => x)),
    z: average(positions.map(({z}) => z))
  }
}
