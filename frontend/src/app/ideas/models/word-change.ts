/** Neighbouring words of two versions of a text that share the same fate. */
export interface WordChange {
  kind: 'kept' | 'removed' | 'added'
  text: string
}
