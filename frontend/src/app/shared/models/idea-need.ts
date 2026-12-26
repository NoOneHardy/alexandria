import type {CoreStatementProposal} from '@alexandria/common/core-statement-proposal-schema'
import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'

/** Why an Idea needs the person now. */
export type IdeaNeed =
  | {kind: 'core-statement'; proposal: CoreStatementProposal}
  | {kind: 'merge'; proposals: MergeProposal[]}
  | {kind: 'question'; openCount: number}
  | {kind: 'move'; nextStage: LifecycleStage}
  | {kind: 'refuted'}
