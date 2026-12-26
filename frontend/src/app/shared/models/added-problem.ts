import type {Problem} from '@alexandria/common/problem-schema'

/** A Problem that was added over a page. */
export interface AddedProblem {
  problem: Problem
  /**
   * It was added on the way to capturing an Idea, so whoever wrote it goes on
   * with what the page showed before.
   */
  withIdea: boolean
}
