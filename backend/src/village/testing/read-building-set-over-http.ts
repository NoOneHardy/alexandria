import {
  type IdeaBuildingSet,
  ideaBuildingSetSchema
} from '@alexandria/common/idea-building-set-schema'
import type {FastifyInstance} from 'fastify'

export async function readBuildingSetOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  ideaId: string
): Promise<IdeaBuildingSet['customBuildingSet']> {
  const response = await app.inject({
    method: 'GET',
    url: `/api/ideas/${ideaId}/building-set`,
    cookies
  })
  return ideaBuildingSetSchema.parse(response.json()).customBuildingSet
}
