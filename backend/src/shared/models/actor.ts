import type {Agent} from './agent.ts'

export interface Actor {
  accountId: string
  displayName: string
  agent: Agent | null
}
