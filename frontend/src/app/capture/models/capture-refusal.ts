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
  /** One of several new Problems isn't added, and `added` names those that are. */
  | {kind: 'problem-failed'; title: string; added: string}
  /** So many new Problems are added, but the Idea isn't captured. */
  | {kind: 'problems-added'; count: number}
  | {
      kind: 'problem-added-before-change'
      problemId: string
      title: string
      /** The change kept the Title, so it can't be added as a second one. */
      titleStays: boolean
    }
