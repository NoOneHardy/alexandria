import {
  healthResponseSchema,
  type HealthResponse,
} from '@alexandria/common/health'
import type { FastifyInstance } from 'fastify'

export function registerHealthRoutes(app: FastifyInstance): void {
  app.get('/api/health', (): HealthResponse =>
    healthResponseSchema.parse({ status: 'ok' }),
  )
}
