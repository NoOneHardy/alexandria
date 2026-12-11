import type {Idea} from '@alexandria/common/idea-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export function setFirstStepOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  idea: Pick<Idea, 'id' | 'version'>,
  firstStep: string
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'PUT',
    url: `/api/ideas/${idea.id}/first-step`,
    cookies,
    payload: {firstStep, version: idea.version}
  })
}
