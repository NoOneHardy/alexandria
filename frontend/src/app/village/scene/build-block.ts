import {BoxGeometry, type BufferGeometry} from 'three'

export function buildBlock(
  width: number,
  height: number,
  depth: number,
  x = 0,
  y = 0,
  z = 0
): BufferGeometry {
  return new BoxGeometry(width, height, depth).translate(x, y + height / 2, z)
}
