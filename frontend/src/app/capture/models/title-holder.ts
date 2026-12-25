/** The Idea that already has the Title someone wants to give a new one. */
export interface TitleHolder {
  /** Where to look at it: a merged original leads to the Idea it went into. */
  ideaId: string
  mergedIntoTitle: string | null
}
