/** What others changed on an Idea since it was shown. */
export interface IdeaChanges {
  /** Who changed what, if that was a single change. */
  onlyChange: string | null
  /** What changed, newest first, if it was more. */
  changes: string[]
}
