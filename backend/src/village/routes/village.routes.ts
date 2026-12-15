import {
  type VillagePlan,
  villagePlanSchema
} from '@alexandria/common/village-plan-schema'
import type {FastifyPluginCallback} from 'fastify'
import type {Village} from '../models/village.ts'

export const villageRoutes: FastifyPluginCallback<{village: Village}> = (
  app,
  {village},
  done
) => {
  app.get('/api/village', (): VillagePlan =>
    villagePlanSchema.parse(village.plan())
  )
  done()
}
