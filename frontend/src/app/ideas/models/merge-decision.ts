import type {Idea} from '@alexandria/common/idea-schema'

/** How a Merge Proposal ended for the person who had it open. */
export type MergeDecision =
  | {
      kind: 'approved'
      /** Null when it could not be read after the Merge. */
      newIdea: Idea | null
      /** What became of the Ideas, for the message. */
      text: string
    }
  | {kind: 'rejected'; text: string}
  /** Another change overtook the Proposal, or someone else decided it. */
  | {kind: 'overtaken'}
