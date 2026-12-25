import type {Measure} from '../measure.ts'

/** For groups that stand in a row: they follow each other, and their counts differ. */
export const FOLLOWS_THE_COUNTS: readonly Measure[] = [
  'width',
  'distance from the left'
]
