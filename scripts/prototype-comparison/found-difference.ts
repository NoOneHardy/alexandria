import type {Difference} from './difference.ts'
import type {Variant} from './variant.ts'

/** A difference in one variant, with what became of it. */
export interface FoundDifference {
  difference: Difference
  variant: Variant
  outcome: 'undecided' | 'approved' | 'left to an issue'
  /** The open issue it is left to. */
  issue?: number
}
