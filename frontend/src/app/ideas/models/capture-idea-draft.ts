import type {IdeaType} from '@alexandria/common/idea-type-schema'
import type {Scale} from '@alexandria/common/scale-schema'
import type {EntryDraft} from './entry-draft'

export interface CaptureIdeaDraft {
  title: string
  coreStatement: string
  ideaType: IdeaType | null
  scale: Scale | null
  questions: EntryDraft[]
  assumptions: EntryDraft[]
}
