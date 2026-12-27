import type {Building} from '@alexandria/common/building-schema'

/** Where the pin of a Building stands on the canvas, in pixels. */
export interface Pin {
  building: Building
  left: number
  top: number
  width: number
  height: number
}
