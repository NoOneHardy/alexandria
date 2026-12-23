import type {Problem} from '@alexandria/common/problem-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export function rewriteProblemOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  problem: Pick<Problem, 'id' | 'version'>,
  statement: string
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'PUT',
    url: `/api/problems/${problem.id}`,
    cookies,
    payload: {statement, version: problem.version}
  })
}
