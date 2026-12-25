/**
 * Why a change to the shown Problem didn't happen. `ideas-linked` is known
 * before asking to delete; `linked-meanwhile` is the backend's refusal after
 * an Idea was linked since the Problem was loaded.
 */
export type ProblemNotice =
  'changed-elsewhere' | 'ideas-linked' | 'linked-meanwhile' | 'not-saved'
