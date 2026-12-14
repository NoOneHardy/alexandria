import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export function deleteProblemOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  problemId: string
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'DELETE',
    url: `/api/problems/${problemId}`,
    cookies
  })
}
