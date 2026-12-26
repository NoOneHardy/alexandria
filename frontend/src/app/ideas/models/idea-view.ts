import type {Idea} from '@alexandria/common/idea-schema'

/** What the Idea shown needs of the place that shows it once a change was made. */
export interface IdeaView {
  /** The element that gets the focus back when the form for the Core Statement closes. */
  coreStatementOpenerId: string
  /** Reads the Idea again after a save that changed more than it answers with. */
  refreshAfterSave: () => Promise<void>
  /** Reads the Idea and its Proposals as they are now. */
  reload: () => Promise<void>
  /** What was pressed often leaves with what it did, and the focus with it. */
  focusIfLost: () => void
  showNewStage: (idea: Idea) => void
}
