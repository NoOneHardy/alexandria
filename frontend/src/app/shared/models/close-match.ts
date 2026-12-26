/** An entry that resembles a text someone writes. */
export interface CloseMatch<Entry> {
  entry: Entry
  /** How much they share: more for rare words and for words of both Titles. */
  points: number
}
