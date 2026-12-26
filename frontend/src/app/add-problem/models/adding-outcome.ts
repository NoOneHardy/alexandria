import type {Problem} from '@alexandria/common/problem-schema'
import type {TitleTakenOutcome} from '../../shared/models/title-taken-outcome'

/**
 * `added-before-change`: the first try saved the Problem although its answer
 * was lost, and the person changed the text before trying again.
 */
export type AddingOutcome =
  | {status: 'added' | 'added-before-change'; problem: Problem}
  | TitleTakenOutcome
