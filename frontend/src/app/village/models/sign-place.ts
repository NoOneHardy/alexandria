import type {CanvasBox} from './canvas-box'

export interface SignPlace extends CanvasBox {
  /** Whether there was no room for the name, only for a small sign. */
  isSmall: boolean
}
