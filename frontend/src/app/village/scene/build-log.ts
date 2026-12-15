import {type BufferGeometry, CylinderGeometry} from 'three'

// A log of a woodpile against a wall, lying along z.
export function buildLog(x: number, y: number): BufferGeometry {
  return new CylinderGeometry(0.07, 0.07, 0.6, 7)
    .rotateX(Math.PI / 2)
    .translate(x, y + 0.1, 0.05)
}
