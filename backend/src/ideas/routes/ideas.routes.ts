import {addNoteBodySchema} from '@alexandria/common/add-note-body-schema'
import {addLinkBodySchema} from '@alexandria/common/add-link-body-schema'
import {addAssumptionBodySchema} from '@alexandria/common/add-assumption-body-schema'
import {addQuestionBodySchema} from '@alexandria/common/add-question-body-schema'
import {answerQuestionBodySchema} from '@alexandria/common/answer-question-body-schema'
import {captureIdeaSchema} from '@alexandria/common/capture-idea-schema'
import {editAssumptionBodySchema} from '@alexandria/common/edit-assumption-body-schema'
import {editQuestionBodySchema} from '@alexandria/common/edit-question-body-schema'
import {graduateIdeaBodySchema} from '@alexandria/common/graduate-idea-body-schema'
import {ideaAndAssumptionPathSchema} from '@alexandria/common/idea-and-assumption-path-schema'
import {ideaAndLinkPathSchema} from '@alexandria/common/idea-and-link-path-schema'
import {ideaAndProblemPathSchema} from '@alexandria/common/idea-and-problem-path-schema'
import {ideaAndQuestionPathSchema} from '@alexandria/common/idea-and-question-path-schema'
import {ideaIdSchema} from '@alexandria/common/idea-id-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {mergeIdeasSchema} from '@alexandria/common/merge-ideas-schema'
import {moveStageBodySchema} from '@alexandria/common/move-stage-body-schema'
import {renameIdeaBodySchema} from '@alexandria/common/rename-idea-body-schema'
import {rewriteCoreStatementBodySchema} from '@alexandria/common/rewrite-core-statement-body-schema'
import {setAssumptionStateBodySchema} from '@alexandria/common/set-assumption-state-body-schema'
import {setFirstStepBodySchema} from '@alexandria/common/set-first-step-body-schema'
import {setIdeaTypeBodySchema} from '@alexandria/common/set-idea-type-body-schema'
import {setScaleBodySchema} from '@alexandria/common/set-scale-body-schema'
import {setQuestionBlockingBodySchema} from '@alexandria/common/set-question-blocking-body-schema'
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

  app.post('/api/merges', (request, reply): Idea => {
    const merge = mergeIdeasSchema.parse(request.body)
    reply.code(201)
    return ideaSchema.parse(ideas.merge(requireActor(request), merge))
  })

  app.get('/api/ideas/:ideaId', (request): Idea => {
    const {ideaId} = ideaIdSchema.parse(request.params)
    return ideaSchema.parse(ideas.get(ideaId))
  })

  app.delete('/api/ideas/:ideaId', (request, reply) => {
    ideas.delete(requireActor(request), {
      ...ideaIdSchema.parse(request.params),
      ...versionQuerySchema.parse(request.query)
    })
    return reply.code(204).send()
  })

  app.put('/api/ideas/:ideaId/title', (request): Idea => {
    const change = {
      ...ideaIdSchema.parse(request.params),
      ...renameIdeaBodySchema.parse(request.body)
    }
    return ideaSchema.parse(ideas.rename(requireActor(request), change))
  })

  app.put('/api/ideas/:ideaId/core-statement', (request): Idea => {
    const change = {
      ...ideaIdSchema.parse(request.params),
      ...rewriteCoreStatementBodySchema.parse(request.body)
    }
    return ideaSchema.parse(
      ideas.rewriteCoreStatement(requireActor(request), change)
    )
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

  app.post('/api/ideas/:ideaId/graduate', (request): Idea => {
    const change = {
      ...ideaIdSchema.parse(request.params),
      ...graduateIdeaBodySchema.parse(request.body)
    }
    return ideaSchema.parse(ideas.graduate(requireActor(request), change))
  })

  app.post('/api/ideas/:ideaId/shelve', (request): Idea => {
    const change = {
      ...ideaIdSchema.parse(request.params),
      ...versionBodySchema.parse(request.body)
    }
    return ideaSchema.parse(ideas.shelve(requireActor(request), change))
  })

  app.post('/api/ideas/:ideaId/revive', (request): Idea => {
    const change = {
      ...ideaIdSchema.parse(request.params),
      ...versionBodySchema.parse(request.body)
    }
    return ideaSchema.parse(ideas.revive(requireActor(request), change))
  })

  app.put('/api/ideas/:ideaId/type', (request): Idea => {
    const change = {
      ...ideaIdSchema.parse(request.params),
      ...setIdeaTypeBodySchema.parse(request.body)
    }
    return ideaSchema.parse(ideas.setIdeaType(requireActor(request), change))
  })

  app.put('/api/ideas/:ideaId/scale', (request): Idea => {
    const change = {
      ...ideaIdSchema.parse(request.params),
      ...setScaleBodySchema.parse(request.body)
    }
    return ideaSchema.parse(ideas.setScale(requireActor(request), change))
  })

  app.put('/api/ideas/:ideaId/first-step', (request): Idea => {
    const change = {
      ...ideaIdSchema.parse(request.params),
      ...setFirstStepBodySchema.parse(request.body)
    }
    return ideaSchema.parse(ideas.setFirstStep(requireActor(request), change))
  })

  app.delete('/api/ideas/:ideaId/first-step', (request): Idea => {
    const change = {
      ...ideaIdSchema.parse(request.params),
      ...versionQuerySchema.parse(request.query)
    }
    return ideaSchema.parse(ideas.clearFirstStep(requireActor(request), change))
  })

  app.post('/api/ideas/:ideaId/questions', (request, reply): Idea => {
    const question = {
      ...ideaIdSchema.parse(request.params),
      ...addQuestionBodySchema.parse(request.body)
    }
    reply.code(201)
    return ideaSchema.parse(ideas.addQuestion(requireActor(request), question))
  })

  app.put(
    '/api/ideas/:ideaId/questions/:questionId/answer',
    (request): Idea => {
      const answer = {
        ...ideaAndQuestionPathSchema.parse(request.params),
        ...answerQuestionBodySchema.parse(request.body)
      }
      return ideaSchema.parse(
        ideas.answerQuestion(requireActor(request), answer)
      )
    }
  )

  app.delete(
    '/api/ideas/:ideaId/questions/:questionId/answer',
    (request): Idea => {
      const reopen = {
        ...ideaAndQuestionPathSchema.parse(request.params),
        ...versionQuerySchema.parse(request.query)
      }
      return ideaSchema.parse(
        ideas.reopenQuestion(requireActor(request), reopen)
      )
    }
  )

  app.put(
    '/api/ideas/:ideaId/questions/:questionId/blocking',
    (request): Idea => {
      const change = {
        ...ideaAndQuestionPathSchema.parse(request.params),
        ...setQuestionBlockingBodySchema.parse(request.body)
      }
      return ideaSchema.parse(
        ideas.setQuestionBlocking(requireActor(request), change)
      )
    }
  )

  app.put('/api/ideas/:ideaId/questions/:questionId/text', (request): Idea => {
    const edit = {
      ...ideaAndQuestionPathSchema.parse(request.params),
      ...editQuestionBodySchema.parse(request.body)
    }
    return ideaSchema.parse(ideas.editQuestion(requireActor(request), edit))
  })

  app.post('/api/ideas/:ideaId/notes', (request, reply): Idea => {
    const note = {
      ...ideaIdSchema.parse(request.params),
      ...addNoteBodySchema.parse(request.body)
    }
    reply.code(201)
    return ideaSchema.parse(ideas.addNote(requireActor(request), note))
  })

  app.post('/api/ideas/:ideaId/assumptions', (request, reply): Idea => {
    const assumption = {
      ...ideaIdSchema.parse(request.params),
      ...addAssumptionBodySchema.parse(request.body)
    }
    reply.code(201)
    return ideaSchema.parse(
      ideas.addAssumption(requireActor(request), assumption)
    )
  })

  app.put(
    '/api/ideas/:ideaId/assumptions/:assumptionId/state',
    (request): Idea => {
      const change = {
        ...ideaAndAssumptionPathSchema.parse(request.params),
        ...setAssumptionStateBodySchema.parse(request.body)
      }
      return ideaSchema.parse(
        ideas.setAssumptionState(requireActor(request), change)
      )
    }
  )

  app.put(
    '/api/ideas/:ideaId/assumptions/:assumptionId/text',
    (request): Idea => {
      const edit = {
        ...ideaAndAssumptionPathSchema.parse(request.params),
        ...editAssumptionBodySchema.parse(request.body)
      }
      return ideaSchema.parse(ideas.editAssumption(requireActor(request), edit))
    }
  )

  app.post('/api/ideas/:ideaId/links', (request, reply): Idea => {
    const link = {
      ...ideaIdSchema.parse(request.params),
      ...addLinkBodySchema.parse(request.body)
    }
    reply.code(201)
    return ideaSchema.parse(ideas.addLink(requireActor(request), link))
  })

  app.delete('/api/ideas/:ideaId/links/:linkId', (request): Idea => {
    const removal = {
      ...ideaAndLinkPathSchema.parse(request.params),
      ...versionQuerySchema.parse(request.query)
    }
    return ideaSchema.parse(ideas.removeLink(requireActor(request), removal))
  })
  done()
}
