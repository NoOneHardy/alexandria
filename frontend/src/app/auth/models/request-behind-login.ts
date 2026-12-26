import type {WaitingAgent} from './waiting-agent'

/** The Connect Request the login page leads back to. */
export type RequestBehindLogin =
  | {state: 'waiting'; agent: WaitingAgent}
  // The label is null when this tab never showed the Agent waiting.
  | {state: 'ran-out'; agentLabel: string | null}
