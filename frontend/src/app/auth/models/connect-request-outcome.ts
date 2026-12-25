/**
 * How a Connect Request ended for the Agent. `already`: an earlier Grant
 * covers it, so nobody was asked.
 */
export type ConnectRequestOutcome = 'allow' | 'deny' | 'already'
