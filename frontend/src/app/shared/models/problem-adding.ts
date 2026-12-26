import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {AddingOutcome} from './adding-outcome'

/** Adds one new Problem, however often it is tried. */
export interface ProblemAdding {
  /** Throws when the Problem wasn't added, or when that can't be found out. */
  add: (input: CreateProblem) => Promise<AddingOutcome>
  /** Whether a lost try saved the Problem, so that no one else did. */
  isFromLostTry: (problem: Problem) => boolean
  readLostTry: () => CreateProblem | null
  /** Takes over the lost try of a form that the end of the session closed. */
  resumeAfter: (lostTry: CreateProblem | null) => void
}
