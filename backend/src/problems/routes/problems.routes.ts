import {createProblemSchema} from '@alexandria/common/create-problem-schema'
import {listProblemsQuerySchema} from '@alexandria/common/list-problems-query-schema'
import {problemIdSchema} from '@alexandria/common/problem-id-schema'
import {type Problem, problemSchema} from '@alexandria/common/problem-schema'
import {
  type ProblemWithLinkedIdeas,
  problemWithLinkedIdeasSchema
} from '@alexandria/common/problem-with-linked-ideas-schema'
import {renameProblemBodySchema} from '@alexandria/common/rename-problem-body-schema'
import {rewriteProblemSchema} from '@alexandria/common/rewrite-problem-schema'
import type {FastifyPluginCallback} from 'fastify'
import type {Ideas} from '../../ideas/index.ts'
import type {Problems} from '../models/problems.ts'

export const problemsRoutes: FastifyPluginCallback<{
  problems: Problems
  ideas: Ideas
}> = (app, {problems, ideas}, done) => {
  app.get('/api/problems', (request): Problem[] =>
    problemSchema
      .array()
      .parse(problems.list(listProblemsQuerySchema.parse(request.query)))
  )

  app.post('/api/problems', (request, reply): Problem => {
    const input = createProblemSchema.parse(request.body)
    reply.code(201)
    return problemSchema.parse(problems.create(input))
  })

  app.get('/api/problems/:problemId', (request): ProblemWithLinkedIdeas => {
    const {problemId} = problemIdSchema.parse(request.params)
    return problemWithLinkedIdeasSchema.parse({
      ...problems.get(problemId),
      linkedIdeas: ideas.list({problemId})
    })
  })

  app.put('/api/problems/:problemId', (request): Problem => {
    const {problemId} = problemIdSchema.parse(request.params)
    const input = rewriteProblemSchema.parse(request.body)
    return problemSchema.parse(problems.rewrite(problemId, input))
  })

  app.put('/api/problems/:problemId/title', (request): Problem => {
    const {problemId} = problemIdSchema.parse(request.params)
    const input = renameProblemBodySchema.parse(request.body)
    return problemSchema.parse(problems.rename(problemId, input))
  })

  app.delete('/api/problems/:problemId', (request, reply) => {
    const {problemId} = problemIdSchema.parse(request.params)
    problems.delete(problemId)
    return reply.code(204).send()
  })
  done()
}
