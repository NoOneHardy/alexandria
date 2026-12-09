import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {FastifyInstance} from 'fastify'

export async function captureIdeaOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  coreStatement: string
): Promise<Idea> {
  const response = await app.inject({
    method: 'POST',
    url: '/api/ideas',
    cookies,
    payload: {coreStatement, ideaType: 'software'}
  })
  return ideaSchema.parse(response.json())
}
