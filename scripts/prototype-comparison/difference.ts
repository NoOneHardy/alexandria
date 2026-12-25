import type {Measure} from './measure.ts'

export interface Difference {
  screen: string
  part: string
  measure: Measure
  prototype: string
  app: string
}
