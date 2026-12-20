import type {Idea} from '@alexandria/common/idea-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {uniqueTitle} from './unique-title.ts'

export function mergeIdeasOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  originals: Pick<Idea, 'id' | 'version'>[],
  {
    title = uniqueTitle(),
    coreStatement = KETTLE_STATEMENT,
    ideaType = 'software'
  }: {title?: string; coreStatement?: string; ideaType?: string} = {}
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: '/api/merges',
    cookies,
    payload: {
      originals: originals.map(({id, version}) => ({ideaId: id, version})),
      title,
      coreStatement,
      ideaType
    }
  })
}
