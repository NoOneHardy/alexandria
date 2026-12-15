import type {Idea} from '@alexandria/common/idea-schema'
import type {FastifyInstance} from 'fastify'
import {uniqueProblemTitle} from '../../problems/testing/unique-problem-title.ts'
import {advanceIdeaOverHttp} from './advance-idea-over-http.ts'
import {captureIdeaOverHttp} from './capture-idea-over-http.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {uniqueTitle} from './unique-title.ts'

export async function captureReadyIdeaOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  title = uniqueTitle(),
  problemTitle = uniqueProblemTitle()
): Promise<Idea> {
  return advanceIdeaOverHttp(
    app,
    cookies,
    await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT, title),
    'ready',
    'small',
    problemTitle
  )
}
