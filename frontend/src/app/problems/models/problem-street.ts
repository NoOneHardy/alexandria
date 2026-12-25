import type {Problem} from '@alexandria/common/problem-schema'
import type {StreetIdea} from '@alexandria/common/street-idea-schema'

/** A Problem with the Ideas that address it, as they stand along its street. */
export interface ProblemStreet {
  problem: Problem
  /** The furthest first. Merged originals are left out. */
  ideas: StreetIdea[]
  /** They don't count as Ideas of the Problem, but keep it from being deleted. */
  mergedOriginals: StreetIdea[]
}
