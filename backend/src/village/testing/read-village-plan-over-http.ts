import {
  type VillagePlan,
  villagePlanSchema
} from '@alexandria/common/village-plan-schema'
import type {FastifyInstance} from 'fastify'

export async function readVillagePlanOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>
): Promise<VillagePlan> {
  const response = await app.inject({
    method: 'GET',
    url: '/api/village',
    cookies
  })
  return villagePlanSchema.parse(response.json())
}
