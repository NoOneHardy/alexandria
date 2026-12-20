export interface IdeaListeners {
  afterCoreStatementChange: (ideaId: string) => void
  beforeDeletion: (idea: {id: string; title: string}) => void
}
