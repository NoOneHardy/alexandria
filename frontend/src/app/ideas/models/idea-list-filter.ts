import type {IdeaType} from '@alexandria/common/idea-type-schema'

export interface IdeaListFilter {
  search: string
  ideaType: IdeaType | null
  problemId: string | null
}
