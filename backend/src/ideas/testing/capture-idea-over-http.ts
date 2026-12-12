import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import type {FastifyInstance} from 'fastify'
import {uniqueTitle} from './unique-title.ts'

export async function captureIdeaOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  coreStatement: string,
  title = uniqueTitle(),
  ideaType: IdeaType = 'software'
): Promise<Idea> {
  const response = await app.inject({
    method: 'POST',
    url: '/api/ideas',
    cookies,
    payload: {title, coreStatement, ideaType}
  })
  return ideaSchema.parse(response.json())
}
