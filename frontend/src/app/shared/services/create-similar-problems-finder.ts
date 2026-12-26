import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {CloseMatch} from '../models/close-match'
import {createCloseMatchFinder} from './create-close-match-finder'

const SIMILAR_PROBLEMS_MAX_COUNT = 3

/** Finds the Problems that share words with a new one, the closest first. */
export function createSimilarProblemsFinder(
  problems: readonly Problem[]
): (written: CreateProblem) => CloseMatch<Problem>[] {
  const findMatches = createCloseMatchFinder(
    problems,
    ({id, title, statement}) => ({title, text: statement, countsAs: id})
  )
  return ({title, statement}) =>
    findMatches({title, text: statement}).slice(0, SIMILAR_PROBLEMS_MAX_COUNT)
}
