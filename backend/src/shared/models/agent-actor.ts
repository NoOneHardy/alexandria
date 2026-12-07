import type {Actor} from './actor.ts'
import type {Agent} from './agent.ts'

export type AgentActor = Actor & {agent: Agent}
