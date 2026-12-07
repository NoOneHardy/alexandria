import type {WebSession} from './web-session.ts'

export type LoginResult =
  | {outcome: 'logged-in'; session: WebSession; returnTo: string}
  | {outcome: 'not-allowed'}
