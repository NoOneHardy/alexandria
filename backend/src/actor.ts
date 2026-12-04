export interface Actor {
  accountId: string
  displayName: string
  agent: Agent | null
}

export interface Agent {
  clientId: string
  name: string
}

export type AgentActor = Actor & {agent: Agent}
