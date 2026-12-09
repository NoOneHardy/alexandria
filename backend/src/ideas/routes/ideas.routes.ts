import {captureIdeaSchema} from '@alexandria/common/capture-idea-schema'
import {ideaAndProblemPathSchema} from '@alexandria/common/idea-and-problem-path-schema'
import {ideaIdSchema} from '@alexandria/common/idea-id-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {moveStageBodySchema} from '@alexandria/common/move-stage-body-schema'
import {versionBodySchema} from '@alexandria/common/version-body-schema'
import {versionQuerySchema} from '@alexandria/common/version-query-schema'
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

  app.get('/api/ideas/:ideaId', (request): Idea => {
    const {ideaId} = ideaIdSchema.parse(request.params)
    return ideaSchema.parse(ideas.get(ideaId))
  })

  app.put('/api/ideas/:ideaId/problems/:problemId', (request): Idea => {
    const change = {
      ...ideaAndProblemPathSchema.parse(request.params),
      ...versionBodySchema.parse(request.body)
    }
    return ideaSchema.parse(ideas.linkProblem(requireActor(request), change))
  })

  app.delete('/api/ideas/:ideaId/problems/:problemId', (request): Idea => {
    const change = {
      ...ideaAndProblemPathSchema.parse(request.params),
      ...versionQuerySchema.parse(request.query)
    }
    return ideaSchema.parse(ideas.unlinkProblem(requireActor(request), change))
  })

  app.put('/api/ideas/:ideaId/stage', (request): Idea => {
    const move = {
      ...ideaIdSchema.parse(request.params),
      ...moveStageBodySchema.parse(request.body)
    }
    return ideaSchema.parse(ideas.moveStage(requireActor(request), move))
  })
  done()
}
