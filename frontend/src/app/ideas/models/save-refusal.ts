interface RefusedAt {
  /** The form or place the change was sent from, or null for the page itself. */
  formKey: string | null
}

/** Why a change to the shown Idea was not saved, and where it was started. */
export type SaveRefusal =
  | (RefusedAt & {
      kind: 'failed'
      /** Sends the change again. A form has its own button for that. */
      retry: (() => void) | null
    })
  | (RefusedAt & {
      kind: 'conflict'
      /** Who changed what, if that was a single change. */
      onlyChange: string | null
      /** What others changed meanwhile, newest first, if it was more. */
      changes: string[]
    })
