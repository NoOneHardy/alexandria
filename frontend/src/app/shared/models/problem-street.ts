import type {Problem} from '@alexandria/common/problem-schema'
import type {StreetIdea} from '@alexandria/common/street-idea-schema'
import type {IdeaNeed} from './idea-need'

/** A Problem with the Ideas that address it, as they stand along its street. */
export interface ProblemStreet {
  problem: Problem
  /** The furthest first. Merged originals are left out. */
  ideas: StreetIdea[]
  /** Why an Idea on the street needs the person, by the Idea's id. */
  needs: ReadonlyMap<string, IdeaNeed>
  /** They don't count as Ideas of the Problem, but keep it from being deleted. */
  mergedOriginals: StreetIdea[]
}
