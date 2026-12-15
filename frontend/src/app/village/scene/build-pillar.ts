import {type BufferGeometry, CylinderGeometry} from 'three'

export function buildPillar(
  radius: number,
  height: number,
  x: number,
  y: number,
  z: number,
  sides = 8
): BufferGeometry {
  return new CylinderGeometry(radius, radius, height, sides).translate(
    x,
    y + height / 2,
    z
  )
}
