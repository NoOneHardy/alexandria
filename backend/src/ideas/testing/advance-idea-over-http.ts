import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'
import type {Scale} from '@alexandria/common/scale-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {createProblemOverHttp} from '../../problems/testing/create-problem-over-http.ts'
import {KETTLE_PROBLEM} from '../../problems/testing/kettle-problem.ts'
import {uniqueProblemTitle} from '../../problems/testing/unique-problem-title.ts'
import {graduateIdeaOverHttp} from './graduate-idea-over-http.ts'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {KETTLE_REPOSITORY_LINK} from './kettle-repository-link.ts'
import {linkProblemOverHttp} from './link-problem-over-http.ts'
import {moveStageOverHttp} from './move-stage-over-http.ts'
import {setFirstStepOverHttp} from './set-first-step-over-http.ts'
import {setScaleOverHttp} from './set-scale-over-http.ts'

export async function advanceIdeaOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  spark: Idea,
  stage: LifecycleStage,
  scale: Scale | null = 'small',
  problemTitle = uniqueProblemTitle()
): Promise<Idea> {
  const {spark: sparkStage, explored, shaped, ready} = lifecycleStageSchema.enum
  let idea = spark
  async function write(
    send: (current: Idea) => Promise<LightMyRequestResponse>
  ): Promise<Idea> {
    idea = ideaSchema.parse((await send(idea)).json())
    return idea
  }
  async function setScale(): Promise<void> {
    if (scale !== null) {
      await write((current) => setScaleOverHttp(app, cookies, current, scale))
    }
  }

  if (stage === sparkStage) {
    await setScale()
    return idea
  }
  const problem = await createProblemOverHttp(
    app,
    cookies,
    KETTLE_PROBLEM,
    problemTitle
  )
  await write((current) =>
    linkProblemOverHttp(app, cookies, current, problem.id)
  )
  await write((current) => moveStageOverHttp(app, cookies, current, explored))
  await setScale()
  if (stage === explored) return idea
  await write((current) => moveStageOverHttp(app, cookies, current, shaped))
  if (stage === shaped) return idea
  await write((current) =>
    setFirstStepOverHttp(app, cookies, current, KETTLE_FIRST_STEP)
  )
  await write((current) => moveStageOverHttp(app, cookies, current, ready))
  if (stage === ready) return idea
  return write((current) =>
    graduateIdeaOverHttp(app, cookies, current, KETTLE_REPOSITORY_LINK)
  )
}
