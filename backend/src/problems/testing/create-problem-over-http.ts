import {type Problem, problemSchema} from '@alexandria/common/problem-schema'
import type {FastifyInstance} from 'fastify'
import {uniqueProblemTitle} from './unique-problem-title.ts'

export async function createProblemOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  statement: string,
  title = uniqueProblemTitle()
): Promise<Problem> {
  const response = await app.inject({
    method: 'POST',
    url: '/api/problems',
    cookies,
    payload: {title, statement}
  })
  return problemSchema.parse(response.json())
}
