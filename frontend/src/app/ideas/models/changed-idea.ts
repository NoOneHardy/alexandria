import type {Idea} from '@alexandria/common/idea-schema'
import type {IdeaChanges} from './idea-changes'

/** An Idea of a Merge that others changed since it was shown. */
export interface ChangedIdea extends IdeaChanges {
  title: Idea['title']
}
