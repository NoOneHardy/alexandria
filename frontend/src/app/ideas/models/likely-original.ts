import type {Idea} from '@alexandria/common/idea-schema'

/** An Idea that may belong in a Merge, and why. */
export interface LikelyOriginal {
  idea: Idea
  reason: string
}
