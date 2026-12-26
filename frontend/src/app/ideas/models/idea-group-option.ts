import type {IdeaGroupChoice} from '../../shared/models/idea-group-choice'
import type {IdeaListEntry} from './idea-list-entry'

/** A group that can be shown, with the rows it would show. */
export interface IdeaGroupOption {
  key: IdeaGroupChoice
  label: string
  entries: IdeaListEntry[]
}
