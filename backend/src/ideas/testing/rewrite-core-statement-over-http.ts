import type {Idea} from '@alexandria/common/idea-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export function rewriteCoreStatementOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  idea: Pick<Idea, 'id' | 'version'>,
  coreStatement: string
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'PUT',
    url: `/api/ideas/${idea.id}/core-statement`,
    cookies,
    payload: {coreStatement, version: idea.version}
  })
}
