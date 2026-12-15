import {type BufferGeometry, ExtrudeGeometry, Shape, Vector2} from 'three'
import {FACING} from './facing'

// A triangular prism with its ridge along x, or along z when turned.
export function buildGableRoof(
  span: number,
  height: number,
  length: number,
  x: number,
  y: number,
  z: number,
  angle = FACING.right
): BufferGeometry {
  const profile = new Shape([
    new Vector2(-span / 2, 0),
    new Vector2(span / 2, 0),
    new Vector2(0, height)
  ])
  return new ExtrudeGeometry(profile, {depth: length, bevelEnabled: false})
    .translate(0, 0, -length / 2)
    .rotateY(angle)
    .translate(x, y, z)
}
