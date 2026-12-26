import type {Idea} from '@alexandria/common/idea-schema'
import {textMatchesSearch} from '@alexandria/common/text-matches-search'

/**
 * Puts the Ideas that can be chosen first, and among them those whose Title
 * matches the search. Otherwise they keep their order.
 */
export function sortFoundIdeas<
  Found extends {idea: Pick<Idea, 'title'>; refused: boolean}
>(found: readonly Found[], search: string): Found[] {
  const rank = ({idea, refused}: Found): number => {
    if (refused) return 2
    return textMatchesSearch([idea.title], search) ? 0 : 1
  }
  return found.toSorted((one, other) => rank(one) - rank(other))
}
