export interface Message {
  text: string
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
