import type {Actor} from '../../shared/models/actor.ts'

export interface WebSession {
  token: string
  expiresAt: Date
  actor: Actor
}
