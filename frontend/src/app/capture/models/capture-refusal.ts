/** Why an Idea isn't captured, or not the way the form has it now. */
export type CaptureRefusal =
  | {kind: 'failed' | 'unanswered' | 'logged-out'}
  | {
      kind: 'captured-before-change'
      ideaId: string
      title: string
      /** Its Links were chosen in the form, but are not saved with it. */
      withoutLinks: boolean
    }
