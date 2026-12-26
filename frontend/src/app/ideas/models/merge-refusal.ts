import type {ChangedIdea} from './changed-idea'

/** Why a Merge by hand was not carried out. */
export type MergeRefusal =
  | {kind: 'failed'}
  | {
      kind: 'overtaken'
      /** The Titles of Ideas that can no longer be merged and left the Merge. */
      leftOut: string[]
      /** Ideas that others changed since they were shown. */
      changed: ChangedIdea[]
    }
