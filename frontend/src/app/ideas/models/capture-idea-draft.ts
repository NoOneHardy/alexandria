import type {IdeaType} from '@alexandria/common/idea-type-schema'
import type {EntryDraft} from './entry-draft'

export interface CaptureIdeaDraft {
  title: string
  coreStatement: string
  ideaType: IdeaType | null
  questions: EntryDraft[]
  assumptions: EntryDraft[]
}
