import {buildingModelPathSchema} from '@alexandria/common/building-model-path-schema'
import type {FastifyPluginCallback} from 'fastify'
import type {BuildingSets} from '../models/building-sets.ts'

export const buildingModelsRoutes: FastifyPluginCallback<{
  buildingSets: BuildingSets
}> = (app, {buildingSets}, done) => {
  app.get('/api/building-models/:modelHash', async (request, reply) => {
    const {modelHash} = buildingModelPathSchema.parse(request.params)
    const model = await buildingSets.readModel(modelHash)
    // The hash names the content, so it never changes. Only people who are
    // logged in may read it, so no cache may share it.
    return reply
      .type('model/gltf-binary')
      .header('cache-control', 'private, max-age=31536000, immutable')
      .send(model)
  })
  done()
}
