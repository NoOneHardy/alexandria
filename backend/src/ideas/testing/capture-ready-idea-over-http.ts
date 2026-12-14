import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {createProblemOverHttp} from '../../problems/testing/create-problem-over-http.ts'
import {KETTLE_PROBLEM} from '../../problems/testing/kettle-problem.ts'
import {uniqueProblemTitle} from '../../problems/testing/unique-problem-title.ts'
import {captureIdeaOverHttp} from './capture-idea-over-http.ts'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {linkProblemOverHttp} from './link-problem-over-http.ts'
import {moveStageOverHttp} from './move-stage-over-http.ts'
import {setFirstStepOverHttp} from './set-first-step-over-http.ts'
import {setScaleOverHttp} from './set-scale-over-http.ts'
import {uniqueTitle} from './unique-title.ts'

export async function captureReadyIdeaOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  title = uniqueTitle(),
  problemTitle = uniqueProblemTitle()
): Promise<Idea> {
  async function sendIdeaWrite(
    write: (idea: Idea) => Promise<LightMyRequestResponse>,
    idea: Idea
  ): Promise<Idea> {
    return ideaSchema.parse((await write(idea)).json())
  }

  const problem = await createProblemOverHttp(
    app,
    cookies,
    KETTLE_PROBLEM,
    problemTitle
  )
  let idea = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT, title)
  idea = await sendIdeaWrite(
    (current) => linkProblemOverHttp(app, cookies, current, problem.id),
    idea
  )
  idea = await sendIdeaWrite(
    (current) => moveStageOverHttp(app, cookies, current, 'explored'),
    idea
  )
  idea = await sendIdeaWrite(
    (current) => setScaleOverHttp(app, cookies, current, 'small'),
    idea
  )
  idea = await sendIdeaWrite(
    (current) => moveStageOverHttp(app, cookies, current, 'shaped'),
    idea
  )
  idea = await sendIdeaWrite(
    (current) => setFirstStepOverHttp(app, cookies, current, KETTLE_FIRST_STEP),
    idea
  )
  return sendIdeaWrite(
    (current) => moveStageOverHttp(app, cookies, current, 'ready'),
    idea
  )
}
