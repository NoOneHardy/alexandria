/** What is compared with a text someone writes. */
export interface MatchedText {
  title: string
  text: string
  /** Texts with the same value repeat each other, so their words count once. */
  countsAs: string
}
