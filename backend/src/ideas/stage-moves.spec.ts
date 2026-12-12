import {accountSchema} from '@alexandria/common/account-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import {stageMoveRefusedSchema} from '@alexandria/common/stage-move-refused-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {createProblemOverHttp} from '../problems/testing/create-problem-over-http.ts'
import {buildContribution} from './testing/build-contribution.ts'
import {addQuestionOverHttp} from './testing/add-question-over-http.ts'
import {answerQuestionOverHttp} from './testing/answer-question-over-http.ts'
import {captureIdeaOverHttp} from './testing/capture-idea-over-http.ts'
import {clearFirstStepOverHttp} from './testing/clear-first-step-over-http.ts'
import {moveStageOverHttp} from './testing/move-stage-over-http.ts'
import {readIdeaOverHttp} from './testing/read-idea-over-http.ts'
import {reviveIdeaOverHttp} from './testing/revive-idea-over-http.ts'
import {linkProblemOverHttp} from './testing/link-problem-over-http.ts'
import {setFirstStepOverHttp} from './testing/set-first-step-over-http.ts'
import {setScaleOverHttp} from './testing/set-scale-over-http.ts'
import {shelveIdeaOverHttp} from './testing/shelve-idea-over-http.ts'
import {KETTLE_STATEMENT} from './testing/kettle-statement.ts'
import {KETTLE_PROBLEM} from '../problems/testing/kettle-problem.ts'
import {KETTLE_QUESTION} from './testing/kettle-question.ts'
import {KETTLE_ANSWER} from './testing/kettle-answer.ts'
import {KETTLE_FIRST_STEP} from './testing/kettle-first-step.ts'
import {UNKNOWN_IDEA} from './testing/unknown-idea.ts'
import {uniqueTitle} from './testing/unique-title.ts'

let app: FastifyInstance
let cookies: Record<string, string>

beforeEach(async () => {
  app = buildTestApp({ALLOWED_GITHUB_IDS: '1'})
  cookies = readSessionCookie(
    await logInThroughFake(app, {id: '1', name: 'Ada Lovelace'})
  )
})

afterEach(async () => {
  await app.close()
})

function moveStage(
  idea: Pick<Idea, 'id' | 'version'>,
  stage: string
): Promise<LightMyRequestResponse> {
  return moveStageOverHttp(app, cookies, idea, stage)
}

function readIdea(ideaId: string): Promise<Idea> {
  return readIdeaOverHttp(app, cookies, ideaId)
}

async function unlinkEveryProblem(idea: Idea): Promise<Idea> {
  let current = idea
  for (const {id} of idea.problems) {
    current = ideaSchema.parse(
      (
        await app.inject({
          method: 'DELETE',
          url: `/api/ideas/${current.id}/problems/${id}?version=${String(current.version)}`,
          cookies
        })
      ).json()
    )
  }
  return current
}

async function captureOtherIdea(): Promise<Idea> {
  const response = await app.inject({
    method: 'POST',
    url: '/api/ideas',
    cookies,
    payload: {
      title: uniqueTitle(),
      coreStatement: 'A stray thought about rain',
      ideaType: 'other'
    }
  })
  return ideaSchema.parse(response.json())
}

async function captureExploredIdea(): Promise<Idea> {
  const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
  const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
  const linked = ideaSchema.parse(
    (await linkProblemOverHttp(app, cookies, kettle, cold.id)).json()
  )
  return ideaSchema.parse((await moveStage(linked, 'explored')).json())
}

async function captureSparkWithFirstStep(): Promise<Idea> {
  return setKettleFirstStep(
    await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
  )
}

async function captureSmallExploredIdea(): Promise<Idea> {
  return setScale(await captureExploredIdea(), 'small')
}

async function captureExploredIdeaWithFirstStep(): Promise<Idea> {
  return setKettleFirstStep(await captureSmallExploredIdea())
}

async function setScale(idea: Idea, scale: string): Promise<Idea> {
  return ideaSchema.parse(
    (await setScaleOverHttp(app, cookies, idea, scale)).json()
  )
}

async function setKettleFirstStep(idea: Idea): Promise<Idea> {
  return ideaSchema.parse(
    (await setFirstStepOverHttp(app, cookies, idea, KETTLE_FIRST_STEP)).json()
  )
}

async function captureShapedIdea(): Promise<Idea> {
  const small = await captureSmallExploredIdea()
  return ideaSchema.parse((await moveStage(small, 'shaped')).json())
}

async function captureReadyIdea(): Promise<Idea> {
  const stepped = await setKettleFirstStep(await captureShapedIdea())
  return ideaSchema.parse((await moveStage(stepped, 'ready')).json())
}

async function askBlockingQuestion(idea: Idea): Promise<Idea> {
  return ideaSchema.parse(
    (
      await addQuestionOverHttp(app, cookies, idea, {
        text: KETTLE_QUESTION,
        blocking: true
      })
    ).json()
  )
}

describe('moving to Shaped', () => {
  it('moves an Explored Idea with a Scale and no open Blocking Question to Shaped', async () => {
    const small = await setScale(await captureExploredIdea(), 'small')

    const response = await moveStage(small, 'shaped')

    expect(response.statusCode).toBe(200)
    const shaped = ideaSchema.parse(response.json())
    expect(shaped.stage).toBe('shaped')
    expect(shaped.contributions.at(-1)).toMatchObject({
      kind: 'stage-changed',
      body: 'shaped'
    })
  })

  it('refuses a move without a Scale and with an unanswered Blocking Question, lists both and changes nothing', async () => {
    const asked = await askBlockingQuestion(await captureExploredIdea())

    const response = await moveStage(asked, 'shaped')

    expect(response.statusCode).toBe(409)
    expect(stageMoveRefusedSchema.parse(response.json())).toMatchObject({
      title: 'Stage requirements missing',
      missingRequirements: ['scale', 'answered-blocking-questions']
    })
    expect(await readIdea(asked.id)).toEqual(asked)
  })

  it('moves an Idea whose Blocking Question is answered to Shaped', async () => {
    const asked = await askBlockingQuestion(
      await setScale(await captureExploredIdea(), 'large')
    )
    const [question] = asked.questions
    const answered = ideaSchema.parse(
      (
        await answerQuestionOverHttp(app, cookies, asked, {
          questionId: question?.id ?? '',
          answer: KETTLE_ANSWER
        })
      ).json()
    )

    const response = await moveStage(answered, 'shaped')

    expect(response.statusCode).toBe(200)
  })

  it('refuses a Spark moving straight to Shaped, even when it meets every requirement', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    const linked = ideaSchema.parse(
      (await linkProblemOverHttp(app, cookies, kettle, cold.id)).json()
    )
    const small = await setScale(linked, 'small')

    const response = await moveStage(small, 'shaped')

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Stage skipped'
    })
    expect(await readIdea(small.id)).toEqual(small)
  })

  it('refuses an Explored Idea that lost its Problem and lists the Problem', async () => {
    const small = await setScale(await captureExploredIdea(), 'small')
    const unlinked = await unlinkEveryProblem(small)

    const response = await moveStage(unlinked, 'shaped')

    expect(response.statusCode).toBe(409)
    expect(stageMoveRefusedSchema.parse(response.json())).toMatchObject({
      missingRequirements: ['problem']
    })
  })

  it.each(['explored', 'spark'])(
    'moves a Shaped Idea back to %s even when its requirements are no longer met',
    async (stage) => {
      const small = await setScale(await captureExploredIdea(), 'small')
      const shaped = ideaSchema.parse((await moveStage(small, 'shaped')).json())
      const unlinked = await unlinkEveryProblem(
        await askBlockingQuestion(shaped)
      )

      const response = await moveStage(unlinked, stage)

      expect(response.statusCode).toBe(200)
      expect(ideaSchema.parse(response.json()).stage).toBe(stage)
    }
  )

  it('keeps a Shaped Idea that gains an unanswered Blocking Question at Shaped and lists it as missing', async () => {
    const small = await setScale(await captureExploredIdea(), 'small')
    const shaped = ideaSchema.parse((await moveStage(small, 'shaped')).json())

    const asked = await askBlockingQuestion(shaped)

    expect(asked).toMatchObject({
      stage: 'shaped',
      missingRequirements: ['answered-blocking-questions', 'first-step']
    })
  })
})

describe('moving to Ready', () => {
  it('moves a Shaped Idea with a First Step to Ready', async () => {
    const stepped = await setKettleFirstStep(await captureShapedIdea())

    const response = await moveStage(stepped, 'ready')

    expect(response.statusCode).toBe(200)
    const ready = ideaSchema.parse(response.json())
    expect(ready).toMatchObject({stage: 'ready', missingRequirements: []})
    expect(ready.contributions.at(-1)).toMatchObject({
      kind: 'stage-changed',
      body: 'ready'
    })
  })

  it('refuses a move without a First Step, lists it and changes nothing', async () => {
    const shaped = await captureShapedIdea()

    const response = await moveStage(shaped, 'ready')

    expect(response.statusCode).toBe(409)
    expect(stageMoveRefusedSchema.parse(response.json())).toMatchObject({
      title: 'Stage requirements missing',
      missingRequirements: ['first-step']
    })
    expect(await readIdea(shaped.id)).toEqual(shaped)
  })

  it('refuses a Shaped Idea that gained an unanswered Blocking Question, even with a First Step', async () => {
    const asked = await askBlockingQuestion(
      await setKettleFirstStep(await captureShapedIdea())
    )

    const response = await moveStage(asked, 'ready')

    expect(response.statusCode).toBe(409)
    expect(stageMoveRefusedSchema.parse(response.json())).toMatchObject({
      missingRequirements: ['answered-blocking-questions']
    })
  })

  it.each([
    ['a Spark', captureSparkWithFirstStep],
    ['an Explored Idea', captureExploredIdeaWithFirstStep]
  ])(
    'refuses %s moving straight to Ready and changes nothing',
    async (_, captureIdea) => {
      const stepped = await captureIdea()

      const response = await moveStage(stepped, 'ready')

      expect(response.statusCode).toBe(409)
      expect(problemDetailsSchema.parse(response.json())).toMatchObject({
        title: 'Stage skipped'
      })
      expect(await readIdea(stepped.id)).toEqual(stepped)
    }
  )

  it('moves a Ready Idea back to Explored', async () => {
    const ready = await captureReadyIdea()

    const response = await moveStage(ready, 'explored')

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json()).stage).toBe('explored')
  })

  it('keeps a Ready Idea that loses its Problem at Ready and lists the Problem as missing', async () => {
    const ready = await captureReadyIdea()

    const unlinked = await unlinkEveryProblem(ready)

    expect(unlinked).toMatchObject({
      stage: 'ready',
      missingRequirements: ['problem']
    })
  })

  it('keeps a Ready Idea whose First Step is cleared at Ready and lists the First Step as missing', async () => {
    const ready = await captureReadyIdea()

    const response = await clearFirstStepOverHttp(app, cookies, ready)

    expect(ideaSchema.parse(response.json())).toMatchObject({
      stage: 'ready',
      missingRequirements: ['first-step']
    })
  })
})

describe('PUT /api/ideas/:ideaId/stage', () => {
  it('moves a Spark with a linked Problem to Explored and records the move for the Account', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    const linked = ideaSchema.parse(
      (await linkProblemOverHttp(app, cookies, kettle, cold.id)).json()
    )

    const response = await moveStage(linked, 'explored')

    expect(response.statusCode).toBe(200)
    const explored = ideaSchema.parse(response.json())
    expect(explored).toMatchObject({stage: 'explored', version: 3})
    expect(explored.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'stage-changed',
        body: 'explored',
        accountId: me.id
      })
    )
  })

  it('refuses a move to Explored without a Problem, lists what is missing and changes nothing', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await moveStage(kettle, 'explored')

    expect(response.statusCode).toBe(409)
    expect(stageMoveRefusedSchema.parse(response.json())).toMatchObject({
      title: 'Stage requirements missing',
      missingRequirements: ['problem']
    })
    expect(await readIdea(kettle.id)).toEqual(kettle)
  })

  it('moves an Explored Idea back to Spark even after it lost its Problem', async () => {
    const explored = await captureExploredIdea()
    const unlinked = await unlinkEveryProblem(explored)

    const response = await moveStage(unlinked, 'spark')

    expect(response.statusCode).toBe(200)
    const spark = ideaSchema.parse(response.json())
    expect(spark.stage).toBe('spark')
    expect(spark.contributions.at(-1)).toMatchObject({
      kind: 'stage-changed',
      body: 'spark'
    })
  })

  it('changes nothing when the Idea is already at the stage', async () => {
    const explored = await captureExploredIdea()

    const response = await moveStage(explored, 'explored')

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json())).toEqual(explored)
  })

  it.each(['spark', 'shaped'])(
    'refuses a move to %s for an Other Idea',
    async (stage) => {
      const rain = await captureOtherIdea()

      const moved = await moveStage(rain, stage)

      expect(moved.statusCode).toBe(409)
      expect(problemDetailsSchema.parse(moved.json())).toMatchObject({
        title: 'Idea outside the Lifecycle'
      })
      expect(await readIdea(rain.id)).toEqual(rain)
    }
  )

  it('refuses a move from a version that is no longer current', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    await linkProblemOverHttp(app, cookies, kettle, cold.id)

    const response = await moveStage(kettle, 'explored')

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Version conflict'
    })
  })

  it('refuses an unknown Idea as not found', async () => {
    const response = await moveStage(UNKNOWN_IDEA, 'explored')

    expect(response.statusCode).toBe(404)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Idea not found'
    })
  })

  it('refuses a stage outside the Lifecycle as a bad request', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await moveStage(kettle, 'finished')

    expect(response.statusCode).toBe(400)
  })
})

describe('POST /api/ideas/:ideaId/shelve', () => {
  it('shelves a Spark, remembers the stage it left and records it for the Account', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await shelveIdeaOverHttp(app, cookies, kettle)

    expect(response.statusCode).toBe(200)
    const shelved = ideaSchema.parse(response.json())
    expect(shelved).toMatchObject({
      stage: 'shelved',
      shelvedFrom: 'spark',
      version: 2
    })
    expect(shelved.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'stage-changed',
        body: 'shelved',
        accountId: me.id
      })
    )
  })

  it('changes nothing when the Idea is already Shelved', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const shelved = ideaSchema.parse(
      (await shelveIdeaOverHttp(app, cookies, kettle)).json()
    )

    const response = await shelveIdeaOverHttp(app, cookies, shelved)

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json())).toEqual(shelved)
  })

  it('refuses shelving from a version that is no longer current and changes nothing', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const stepped = await setKettleFirstStep(kettle)

    const response = await shelveIdeaOverHttp(app, cookies, kettle)

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Version conflict'
    })
    expect(await readIdea(kettle.id)).toEqual(stepped)
  })

  it.each([
    ['explored', captureExploredIdea],
    ['shaped', captureShapedIdea],
    ['ready', captureReadyIdea]
  ])(
    'shelves an Idea at %s, remembers that stage and lists nothing missing',
    async (stage, captureIdea) => {
      const idea = await captureIdea()

      const response = await shelveIdeaOverHttp(app, cookies, idea)

      expect(response.statusCode).toBe(200)
      expect(ideaSchema.parse(response.json())).toMatchObject({
        stage: 'shelved',
        shelvedFrom: stage,
        missingRequirements: []
      })
    }
  )
})

describe('shelving and reviving an Other Idea', () => {
  it.each([
    ['shelving', shelveIdeaOverHttp],
    ['reviving', reviveIdeaOverHttp]
  ])('refuses %s an Other Idea and changes nothing', async (_, write) => {
    const rain = await captureOtherIdea()

    const refused = await write(app, cookies, rain)

    expect(refused.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(refused.json())).toMatchObject({
      title: 'Idea outside the Lifecycle'
    })
    expect(await readIdea(rain.id)).toEqual(rain)
  })
})

describe('POST /api/ideas/:ideaId/revive', () => {
  async function shelve(idea: Idea): Promise<Idea> {
    return ideaSchema.parse(
      (await shelveIdeaOverHttp(app, cookies, idea)).json()
    )
  }

  it('revives a Shelved Idea to the stage it left and records it for the Account', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const shelved = await shelve(await captureShapedIdea())

    const response = await reviveIdeaOverHttp(app, cookies, shelved)

    expect(response.statusCode).toBe(200)
    const revived = ideaSchema.parse(response.json())
    expect(revived).toMatchObject({
      stage: 'shaped',
      shelvedFrom: null,
      missingRequirements: ['first-step'],
      version: shelved.version + 1
    })
    expect(revived.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'stage-changed',
        body: 'shaped',
        accountId: me.id
      })
    )
  })

  it('changes nothing when the Idea is not Shelved', async () => {
    const explored = await captureExploredIdea()

    const response = await reviveIdeaOverHttp(app, cookies, explored)

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json())).toEqual(explored)
  })

  it.each(['spark', 'shaped'])(
    'refuses moving a Shelved Idea to %s and changes nothing',
    async (stage) => {
      const shelved = await shelve(await captureExploredIdea())

      const response = await moveStage(shelved, stage)

      expect(response.statusCode).toBe(409)
      expect(problemDetailsSchema.parse(response.json())).toMatchObject({
        title: 'Idea shelved'
      })
      expect(await readIdea(shelved.id)).toEqual(shelved)
    }
  )

  it('revives a Ready Idea that lost its Problem and First Step while Shelved, without checking requirements', async () => {
    const shelved = await shelve(await captureReadyIdea())
    const unlinked = await unlinkEveryProblem(shelved)
    const cleared = ideaSchema.parse(
      (await clearFirstStepOverHttp(app, cookies, unlinked)).json()
    )

    const response = await reviveIdeaOverHttp(app, cookies, cleared)

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json())).toMatchObject({
      stage: 'ready',
      missingRequirements: ['problem', 'first-step']
    })
  })
})

describe('missing requirements', () => {
  it('lists a linked Problem as missing for a Spark without one', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    expect(kettle.missingRequirements).toEqual(['problem'])
  })

  it('lists nothing missing once a Problem is linked', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)

    const response = await linkProblemOverHttp(app, cookies, kettle, cold.id)

    expect(ideaSchema.parse(response.json()).missingRequirements).toEqual([])
  })

  it('keeps an Explored Idea that loses its Problem at Explored and lists the Problem as missing', async () => {
    const explored = await captureExploredIdea()

    const unlinked = await unlinkEveryProblem(explored)

    expect(unlinked).toMatchObject({
      stage: 'explored',
      missingRequirements: ['problem', 'scale']
    })
  })

  it('lists nothing missing for an Other Idea', async () => {
    const rain = await captureOtherIdea()

    expect(rain.missingRequirements).toEqual([])
  })
})
