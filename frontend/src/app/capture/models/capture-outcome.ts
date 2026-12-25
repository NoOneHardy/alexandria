import type {Idea} from '@alexandria/common/idea-schema'
import type {TitleTakenOutcome} from '../../shared/models/title-taken-outcome'

/**
 * `captured-before-change`: the first try saved the Idea although its answer
 * was lost, and the person changed the text before trying again.
 */
export type CaptureOutcome =
  | {status: 'captured' | 'captured-before-change'; idea: Idea}
  | TitleTakenOutcome
