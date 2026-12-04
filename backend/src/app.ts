import Fastify, {type FastifyInstance} from 'fastify'
import type {Config} from './config.ts'
import {openDatabase} from './db/database.ts'
import {registerHealthRoutes} from './http/health-routes.ts'

export function buildApp(config: Config): FastifyInstance {
  const db = openDatabase(config.DATABASE_PATH)
  const app = Fastify({logger: {level: config.LOG_LEVEL}})
  app.addHook('onClose', () => {
    db.$client.close()
  })
  registerHealthRoutes(app)
  return app
}
