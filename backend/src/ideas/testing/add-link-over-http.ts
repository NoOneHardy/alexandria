import type {Idea} from '@alexandria/common/idea-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export function addLinkOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  idea: Pick<Idea, 'id' | 'version'>,
  link: {type: string; linkedIdeaId: string}
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: `/api/ideas/${idea.id}/links`,
    cookies,
    payload: {...link, version: idea.version}
  })
}
