import type {IdeaType} from '@alexandria/common/idea-type-schema'

/** What is an empty string narrows nothing, as in the selects that set it. */
export interface IdeaListFilter {
  search: string
  ideaType: IdeaType | ''
  problemId: string
}
