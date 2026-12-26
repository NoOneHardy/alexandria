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
  /** Nobody knows whether a new Problem is added, by its Title. */
  | {kind: 'problem-unanswered'; title: string}
  /** So many new Problems are added now, but the Idea isn't captured. */
  | {kind: 'problems-added'; count: number}
  | {kind: 'problem-added-before-change'; problemId: string; title: string}
