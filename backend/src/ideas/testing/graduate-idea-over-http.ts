import type {Idea} from '@alexandria/common/idea-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export function graduateIdeaOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  idea: Pick<Idea, 'id' | 'version'>,
  graduationLink: string | undefined
): Promise<LightMyRequestResponse> {
  const body = {link: graduationLink, version: idea.version}
  return app.inject({
    method: 'POST',
    url: `/api/ideas/${idea.id}/graduate`,
    cookies,
    payload: body
  })
}
