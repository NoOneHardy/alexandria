import type {Measure} from './measure.ts'

export interface MeasuredElement {
  left: number
  right: number
  top: number
  bottom: number
  /** Sizes and distances are numbers in px, everything else is a text. */
  values: Partial<Record<Measure, number | string>>
}
