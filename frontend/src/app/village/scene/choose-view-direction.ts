import {Vector3} from 'three'
import type {ViewFrame} from '../models/view-frame'

// From the ground towards the camera. The camera keeps it until the whole
// Village is shown again, so the Village never turns under the person's hand.
export function chooseViewDirection(
  ground: {x: number; z: number},
  viewport: ViewFrame['viewport']
): Vector3 {
  const uprightScreen = viewport.width < viewport.height * 0.8
  const wideVillage = ground.x > ground.z * 1.3
  // Straight along the x axis the camera would have no "up" left on the ground.
  return uprightScreen && wideVillage
    ? new Vector3(1, 1.9, 0.001)
    : new Vector3(0, 1.25, 1)
}
