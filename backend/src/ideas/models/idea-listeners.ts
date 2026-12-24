export interface IdeaListeners {
  afterCoreStatementChange: (ideaId: string) => void
  afterMerge: (originalId: string) => void
  /** The Idea Graduated or was retyped to Other. */
  afterBecomingUnmergeable: (ideaId: string) => void
  beforeDeletion: (idea: {id: string; title: string}) => void
  /** For what no transaction can undo, such as deleting files. */
  afterDeletion: (ideaId: string) => void
}
