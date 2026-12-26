import type {ProblemGroup} from './problem-group'
import type {ProblemStreet} from '../../shared/models/problem-street'

/** A group of Problems as its button names it, with the Problems the search leaves in it. */
export interface GroupOfProblems {
  group: ProblemGroup
  label: string
  streets: ProblemStreet[]
}
