import type {Idea} from '@alexandria/common/idea-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export function deleteIdeaOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  idea: Pick<Idea, 'id' | 'version'>
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'DELETE',
    url: `/api/ideas/${idea.id}?version=${String(idea.version)}`,
    cookies
  })
}
