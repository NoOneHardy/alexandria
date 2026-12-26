import type {ChosenProblem} from '@alexandria/common/chosen-problem-schema'
import type {Problem} from '@alexandria/common/problem-schema'

/**
 * Whether the Idea can be captured now, or which new Problem stands in the way.
 * `added-before-change`: a first try saved it although its answer was lost, and
 * the person changed the text before trying again.
 */
export type NewProblemsOutcome =
  | {status: 'added'}
  | {status: 'title-taken'; refused: ChosenProblem; holderId: string}
  | {status: 'added-before-change'; changed: ChosenProblem; added: Problem}
