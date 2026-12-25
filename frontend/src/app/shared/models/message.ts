export interface Message {
  text: string
  /** Ways on from here, such as opening the Idea the message names. */
  actions?: readonly {label: string; run: () => void}[]
  /** Keeps the message until it is dismissed, replaced or the page is left. */
  stays?: boolean
  /** Offered only where the change can be taken back. */
  undo?: {
    /** Resolves to whether the change was taken back. */
    run: () => Promise<boolean>
    /** "Undo" unless the change has a name of its own for it. */
    label?: string
    /** What the message says afterwards, "Undone" by default. */
    undoneText?: string
  }
}
