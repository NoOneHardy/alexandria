/** A text cut in three, so that what a search found can be marked. */
export interface TextAroundMatch {
  /** Shortened at its start when the match stands far in. */
  before: string
  match: string
  after: string
}
