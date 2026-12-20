import type {MergeIdeas} from '@alexandria/common/merge-ideas-schema'

export interface MergeIdeasDraft {
  title: string
  coreStatement: string
  ideaType: MergeIdeas['ideaType'] | null
}
