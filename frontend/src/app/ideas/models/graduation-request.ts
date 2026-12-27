import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import type {LooseEnd} from './loose-end'

/** What the confirmation of a Graduation names, and how to go through with it. */
export interface GraduationRequest {
  title: string
  link: string
  looseEnds: readonly LooseEnd[]
  /** The open Merge Proposals that turn stale. */
  staleMerges: readonly MergeProposal[]
  /** Ends once the Idea has Graduated or it is said why not. */
  graduate: () => Promise<unknown>
}
