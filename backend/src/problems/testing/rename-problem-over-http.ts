import type {Problem} from '@alexandria/common/problem-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export function renameProblemOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  problem: Pick<Problem, 'id' | 'version'>,
  title: string
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'PUT',
    url: `/api/problems/${problem.id}/title`,
    cookies,
    payload: {title, version: problem.version}
  })
}
