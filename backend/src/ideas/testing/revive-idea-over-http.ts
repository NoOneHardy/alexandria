import type {Idea} from '@alexandria/common/idea-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export function reviveIdeaOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  idea: Pick<Idea, 'id' | 'version'>
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: `/api/ideas/${idea.id}/revive`,
    cookies,
    payload: {version: idea.version}
  })
}
