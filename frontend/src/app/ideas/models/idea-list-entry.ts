import type {Idea} from '@alexandria/common/idea-schema'
import type {IdeaNeed} from '../../shared/models/idea-need'

/** A row in the list of Ideas. */
export interface IdeaListEntry {
  key: string
  idea: Idea
  need: IdeaNeed | null
}
