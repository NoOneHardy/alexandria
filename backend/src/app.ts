import Fastify, { type FastifyInstance } from 'fastify';
import type { Config } from './config.ts'
import { registerHealthRoutes } from './http/health-routes.ts'

export function buildApp(config: Config): FastifyInstance {
  const app = Fastify({ logger: { level: config.LOG_LEVEL } })
  registerHealthRoutes(app)
  return app
}
