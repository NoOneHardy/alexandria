import type {Idea} from '@alexandria/common/idea-schema'
import type {IdeaGroupChoice} from './idea-group-choice'

/** A group that can be shown, with the Ideas it would show. */
export interface IdeaGroupOption {
  key: IdeaGroupChoice
  label: string
  ideas: Idea[]
}
