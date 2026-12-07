import type {FastifyRequest} from 'fastify'
import type {Actor} from '../shared/models/actor.ts'

export function actorOf(request: FastifyRequest): Actor {
  if (request.actor === null) {
    throw new Error(`No actor was resolved for ${request.url}`)
  }
  return request.actor
}
