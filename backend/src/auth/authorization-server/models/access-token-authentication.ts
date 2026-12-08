import type {AgentActor} from '../../../shared/models/agent-actor.ts'

export interface AccessTokenAuthentication {
  actor: AgentActor
  scopes: string[]
  expiresAt: number
}
