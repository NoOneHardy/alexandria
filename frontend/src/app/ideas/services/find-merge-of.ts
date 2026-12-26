import type {Idea} from '@alexandria/common/idea-schema'

/** The Idea that exactly these were merged into under this Title, if any. */
export function findMergeOf(
  originals: readonly Idea[],
  title: string,
  ideas: readonly Idea[]
): Idea | null {
  const areMerged = originals.every(({id}) =>
    ideas.some((idea) => idea.id === id && idea.mergedIntoTitle === title)
  )
  return areMerged ? (ideas.find((idea) => idea.title === title) ?? null) : null
}
