import type {Idea} from '@alexandria/common/idea-schema'
import {isMergedOriginal} from '@alexandria/common/is-merged-original'
import type {Problem} from '@alexandria/common/problem-schema'
import type {LikelyIdea} from '../../shared/models/likely-idea'
import {createRelatedIdeasFinder} from '../../shared/services/create-related-ideas-finder'

/**
 * The Ideas that may address a Problem: those that share words with it, the
 * closest first, then those in the Lifecycle that still miss a Problem.
 */
export function listLikelyIdeas(
  {id, title, statement}: Problem,
  ideas: readonly Idea[]
): LikelyIdea[] {
  const unlinked = ideas.filter(
    ({problems}) => !problems.some((problem) => problem.id === id)
  )
  const similarIds = createRelatedIdeasFinder(unlinked)({
    title,
    coreStatement: statement
  }).map(({idea}) => idea.id)
  const withoutProblem = unlinked
    .filter(
      (idea) =>
        idea.stage !== null &&
        idea.problems.length === 0 &&
        !isMergedOriginal(idea) &&
        !similarIds.includes(idea.id)
    )
    .toSorted((idea, other) => idea.title.localeCompare(other.title))
  return [
    ...similarIds.map((ideaId) => ({ideaId, reason: 'Similar words'})),
    ...withoutProblem.map((idea) => ({
      ideaId: idea.id,
      reason: 'Has no Problem yet'
    }))
  ]
}
