import type {ChangedIdea} from './changed-idea'

/** Why a Merge Proposal was not approved. */
export type MergeDecisionRefusal =
  | {kind: 'failed'}
  | {
      /** Others changed Ideas since they were shown. They are shown as they are now. */
      kind: 'changed'
      changed: ChangedIdea[]
      /** Whether the change is something the new Spark gets as well. */
      goesAlong: boolean
    }
