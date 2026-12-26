/** What others changed on the Ideas of a Merge, in words. */
export interface DescribedChanges {
  /** The start of a sentence, such as "Claude asked a Question on “Teapot”". */
  sentence: string
  /** The changes one by one, unless the sentence already says it all. */
  listed: string[]
}
