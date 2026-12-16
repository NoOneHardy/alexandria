import type {VillageCell} from './models/village-cell.ts'

// The spiral fills the half of the grid in front of the Brickyard, ring by
// ring around the centre, so the Brickyard stays at the Village's edge. Ring r
// holds 4r + 1 cells: up its right side, across its top, down its left side.
export function findSpiralCell(location: number): VillageCell {
  if (location === 0) return {x: 0, z: 0}
  let ring = 1
  let step = location - 1
  while (step >= 4 * ring + 1) {
    step -= 4 * ring + 1
    ring += 1
  }
  if (step <= ring) return {x: ring, z: step}
  if (step <= 3 * ring) return {x: 2 * ring - step, z: ring}
  return {x: -ring, z: 4 * ring - step}
}
