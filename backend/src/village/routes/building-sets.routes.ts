import {
  type IdeaBuildingSet,
  ideaBuildingSetSchema
} from '@alexandria/common/idea-building-set-schema'
import {ideaIdSchema} from '@alexandria/common/idea-id-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {versionQuerySchema} from '@alexandria/common/version-query-schema'
import type {FastifyPluginCallback} from 'fastify'
import {requireActor} from '../../auth/index.ts'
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

  app.delete('/api/ideas/:ideaId/building-set', (request): Idea => {
    const removal = {
      ...ideaIdSchema.parse(request.params),
      ...versionQuerySchema.parse(request.query)
    }
    return ideaSchema.parse(buildingSets.remove(requireActor(request), removal))
  })

  done()
}
