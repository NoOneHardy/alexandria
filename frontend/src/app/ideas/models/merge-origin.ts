/** Where a Merge was opened from, which is where it leads back to. */
export interface MergeOrigin {
  title: string
  address: readonly string[]
  /** Whether it is an Idea rather than a list. */
  isIdea: boolean
}
