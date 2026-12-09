import {captureIdeaSchema} from '@alexandria/common/capture-idea-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {FastifyPluginCallback} from 'fastify'
import {requireActor} from '../../auth/index.ts'
import type {Ideas} from '../models/ideas.ts'

export const ideasRoutes: FastifyPluginCallback<{ideas: Ideas}> = (
  app,
  {ideas},
  done
) => {
  app.get('/api/ideas', (): Idea[] => ideaSchema.array().parse(ideas.list()))

  app.post('/api/ideas', (request, reply): Idea => {
    const input = captureIdeaSchema.parse(request.body)
    reply.code(201)
    return ideaSchema.parse(ideas.capture(requireActor(request), input))
  })
  done()
}
