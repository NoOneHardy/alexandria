import type {Difference} from './difference.ts'

/** An approved row of "Departures from the prototype" in a screen's record. */
export interface Departure extends Omit<Difference, 'measure'> {
  // As written in the record, so it may be a word that nothing measures.
  measure: string
  where: string
}
