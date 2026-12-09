import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {FastifyInstance} from 'fastify'

export async function readIdeaOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  ideaId: string
): Promise<Idea> {
  const response = await app.inject({
    method: 'GET',
    url: `/api/ideas/${ideaId}`,
    cookies
  })
  return ideaSchema.parse(response.json())
}
