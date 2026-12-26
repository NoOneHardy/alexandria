/**
 * `saved-before-change`: the first try saved it although its answer was lost,
 * and the person changed the text before trying again.
 */
export interface OnceOnlyOutcome<Saved> {
  status: 'saved' | 'saved-before-change'
  saved: Saved
}
