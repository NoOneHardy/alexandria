export interface IdeaListeners {
  afterCoreStatementChange: (ideaId: string) => void
  afterMerge: (originalId: string) => void
  beforeDeletion: (idea: {id: string; title: string}) => void
}
