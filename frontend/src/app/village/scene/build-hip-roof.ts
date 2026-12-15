import {type BufferGeometry, ConeGeometry} from 'three'

export function buildHipRoof(
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number
): BufferGeometry {
  return new ConeGeometry(Math.SQRT1_2, height, 4)
    .rotateY(Math.PI / 4)
    .scale(width, 1, depth)
    .translate(x, y + height / 2, z)
}
