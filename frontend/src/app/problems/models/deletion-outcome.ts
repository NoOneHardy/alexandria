/**
 * How deleting a Problem ended. After `still-linked` its street has the Ideas
 * that keep it, after `still-linked-not-loaded` they could not be loaded.
 */
export type DeletionOutcome =
  'deleted' | 'still-linked' | 'still-linked-not-loaded' | 'failed'
