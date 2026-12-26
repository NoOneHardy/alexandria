/** Why a Problem isn't added, or not the way the form has it now. */
export type AddingRefusal =
  | {kind: 'failed' | 'unanswered' | 'logged-out'}
  | {kind: 'added-before-change'; problemId: string; title: string}
