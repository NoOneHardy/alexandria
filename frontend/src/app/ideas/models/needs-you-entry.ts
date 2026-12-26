import type {IdeaNeed} from '../../shared/models/idea-need'

/** One decision that waits for the person: an Idea, or a Merge of several. */
export interface NeedsYouEntry {
  /** The id of the Idea, or of the Merge Proposal. */
  key: string
  /** The Ideas it concerns. The first one is drawn. */
  ideaIds: readonly [string, ...string[]]
  need: IdeaNeed
}
