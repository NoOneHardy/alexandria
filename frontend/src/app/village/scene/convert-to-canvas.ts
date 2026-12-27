import {Vector2} from 'three'
import type {ViewFrame} from '../models/view-frame'

/** From normalised device coordinates, as a projection gives them, to pixels. */
export function convertToCanvas(
  {x, y}: {x: number; y: number},
  {width, height}: ViewFrame['viewport']
): Vector2 {
  return new Vector2(((x + 1) / 2) * width, ((1 - y) / 2) * height)
}
