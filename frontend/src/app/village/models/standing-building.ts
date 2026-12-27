import type {Vector3} from 'three'

/** The middle of a Building where it meets the ground, and its highest point. */
export interface StandingBuilding {
  foot: Vector3
  top: Vector3
}
