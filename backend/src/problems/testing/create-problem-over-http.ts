import {type Problem, problemSchema} from '@alexandria/common/problem-schema'
import type {FastifyInstance} from 'fastify'

export async function createProblemOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  statement: string
): Promise<Problem> {
  const response = await app.inject({
    method: 'POST',
    url: '/api/problems',
    cookies,
    payload: {statement}
  })
  return problemSchema.parse(response.json())
}
