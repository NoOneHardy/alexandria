import type {IdeaRow} from '../../shared/models/idea-row'

/** Something open on an Idea that deserves a second look before it Graduates. */
export interface LooseEnd {
  /** Where on the Idea's page it is dealt with. */
  place: 'proposal' | Extract<IdeaRow, 'questions' | 'assumptions'>
  /** Names it on its own, such as "2 Untested Assumptions". */
  title: string
  /** Names it within a sentence. */
  inSentence: string
  /** What becomes of it at Graduation. */
  consequence: string
  /** The Questions or Assumptions themselves. */
  texts: string[]
}
