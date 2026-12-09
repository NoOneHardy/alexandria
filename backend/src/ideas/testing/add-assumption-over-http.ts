import type {Idea} from '@alexandria/common/idea-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export function addAssumptionOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  idea: Pick<Idea, 'id' | 'version'>,
  text: string
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: `/api/ideas/${idea.id}/assumptions`,
    cookies,
    payload: {text, version: idea.version}
  })
}
