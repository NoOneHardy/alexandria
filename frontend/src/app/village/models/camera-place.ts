import type {Vector3} from 'three'

/** Where the camera stands and the point on the ground it looks at. */
export interface CameraPlace {
  position: Vector3
  target: Vector3
}
