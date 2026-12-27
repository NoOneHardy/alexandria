import type {PressReach} from '../models/press-reach'

/**
 * A press that moves further than `slip` is a drag of the camera, not a click.
 * It may miss a pin or a Building by the rest: a finger covers what it aims at.
 */
export const PRESS_TOLERANCE_PX: Record<
  'mouse' | 'touch',
  PressReach & {slip: number}
> = {
  mouse: {slip: 4, besidePin: 1, besideBuilding: 9},
  touch: {slip: 9, besidePin: 5, besideBuilding: 26}
}
