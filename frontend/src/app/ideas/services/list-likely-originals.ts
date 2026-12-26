import type {Idea} from '@alexandria/common/idea-schema'
import {isMergeableIdea} from '@alexandria/common/is-mergeable-idea'
import {LINK_RELATIONSHIP_LABELS} from '@alexandria/common/link-relationship-labels'
import {linkRelationshipSchema} from '@alexandria/common/link-relationship-schema'
import type {LikelyOriginal} from '../models/likely-original'

const alternativeTo = linkRelationshipSchema.enum['alternative-to']

/**
 * The Ideas that may belong in a Merge with the chosen ones: those that share a
 * Problem, the most shared ones first, then their Alternatives.
 */
export function listLikelyOriginals(
  chosen: readonly Idea[],
  ideas: readonly Idea[]
): LikelyOriginal[] {
  const chosenIds = new Set(chosen.map(({id}) => id))
  const candidates = ideas.filter(
    (idea) => isMergeableIdea(idea) && !chosenIds.has(idea.id)
  )
  const problems = new Map(
    chosen.flatMap((idea) =>
      idea.problems.map((problem) => [problem.id, problem])
    )
  )
  const shareProblem = candidates
    .map((idea) => ({
      idea,
      shared: [...problems.values()].filter(({id}) =>
        idea.problems.some((problem) => problem.id === id)
      )
    }))
    .toSorted((one, other) => other.shared.length - one.shared.length)
    .flatMap(({idea, shared: [first]}): LikelyOriginal[] =>
      first === undefined
        ? []
        : [{idea, reason: `Shares the Problem “${first.title}”`}]
    )
  const alternatives = candidates
    .filter((idea) => shareProblem.every((likely) => likely.idea !== idea))
    .flatMap((idea): LikelyOriginal[] => {
      const link = idea.links.find(
        ({relationship, linkedIdea}) =>
          relationship === alternativeTo && chosenIds.has(linkedIdea.id)
      )
      return link === undefined
        ? []
        : [
            {
              idea,
              reason: `${LINK_RELATIONSHIP_LABELS[alternativeTo]} “${link.linkedIdea.title}”`
            }
          ]
    })
  return [...shareProblem, ...alternatives]
}
