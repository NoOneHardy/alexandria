import type {Idea} from '@alexandria/common/idea-schema'

/** An Idea that resembles the one being written. */
export interface RelatedMatch {
  idea: Idea
  /** The merged original that matched, when it led to this Idea. */
  mergedOriginalTitle: string | null
}
