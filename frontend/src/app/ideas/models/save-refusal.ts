interface RefusedAt {
  /** The form the change was sent from, or null for a change without one. */
  formKey: string | null
}

/** Why a change to the shown Idea was not saved, and where it was started. */
export type SaveRefusal =
  | (RefusedAt & {kind: 'failed'})
  | (RefusedAt & {
      kind: 'conflict'
      /** What others changed meanwhile, newest first. */
      changes: string[]
    })
