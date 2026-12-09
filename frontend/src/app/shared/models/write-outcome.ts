export type WriteOutcome<T> = {status: 'saved'; value: T} | {status: 'conflict'}
