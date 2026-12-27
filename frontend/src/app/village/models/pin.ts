import type {Building} from '@alexandria/common/building-schema'
import type {CanvasBox} from './canvas-box'

/** Where the pin of a Building stands on the canvas, in pixels. */
export interface Pin extends CanvasBox {
  building: Building
}
