import type {Idea} from '@alexandria/common/idea-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export function moveStageOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  idea: Pick<Idea, 'id' | 'version'>,
  stage: string
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'PUT',
    url: `/api/ideas/${idea.id}/stage`,
    cookies,
    payload: {stage, version: idea.version}
  })
}
