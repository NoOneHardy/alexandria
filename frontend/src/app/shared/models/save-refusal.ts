interface RefusedAt {
  /** The form or place the change was sent from, or null for the page itself. */
  formKey: string | null
}

/** Why a change to the shown record was not saved, and where it was started. */
export type SaveRefusal =
  | (RefusedAt & {
      kind: 'failed'
      /** Sends the change again. A form has its own button for that. */
      retry: (() => void) | null
    })
  | (RefusedAt & {
      kind: 'conflict'
      /** What happened meanwhile, as the start of the sentence that goes on with "so your change was not saved". */
      cause: string
      /** What others changed meanwhile, newest first, if it was more than one change. */
      changes: string[]
    })
