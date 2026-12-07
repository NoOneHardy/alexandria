import {
  healthResponseSchema,
  type HealthResponse
} from '@alexandria/common/health-response-schema'
import type {FastifyPluginCallback} from 'fastify'

export const healthRoutes: FastifyPluginCallback = (app, _options, done) => {
  app.get('/api/health', (): HealthResponse =>
    healthResponseSchema.parse({status: 'ok'})
  )
  done()
}
