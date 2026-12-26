import type {Idea} from '@alexandria/common/idea-schema'

/**
 * The Idea at the end of the Merges a merged original went into, or the Idea
 * itself when it wasn't merged. Where a new Idea is missing, the way ends.
 */
export function followMerges(idea: Idea, ideas: readonly Idea[]): Idea {
  const followed = new Set([idea.id])
  let reached = idea
  for (;;) {
    const {mergedIntoTitle} = reached
    const next = ideas.find(
      ({id, title}) => title === mergedIntoTitle && !followed.has(id)
    )
    if (next === undefined) return reached
    followed.add(next.id)
    reached = next
  }
}
