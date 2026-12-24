import {
  type IdeaBuildingSet,
  ideaBuildingSetSchema
} from '@alexandria/common/idea-building-set-schema'
import {ideaIdSchema} from '@alexandria/common/idea-id-schema'
import type {FastifyPluginCallback} from 'fastify'
import type {BuildingSets} from '../models/building-sets.ts'

export const buildingSetsRoutes: FastifyPluginCallback<{
  buildingSets: BuildingSets
}> = (app, {buildingSets}, done) => {
  app.get('/api/ideas/:ideaId/building-set', (request): IdeaBuildingSet => {
    const {ideaId} = ideaIdSchema.parse(request.params)
    return ideaBuildingSetSchema.parse({
      customBuildingSet: buildingSets.find(ideaId)
    })
  })
  done()
}
