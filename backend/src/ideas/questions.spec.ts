import {accountSchema} from '@alexandria/common/account-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {addQuestionOverHttp} from './testing/add-question-over-http.ts'
import {answerQuestionOverHttp} from './testing/answer-question-over-http.ts'
import {captureIdeaOverHttp} from './testing/capture-idea-over-http.ts'
import {KETTLE_STATEMENT} from './testing/kettle-statement.ts'
import {WHO_SHARES} from './testing/who-shares.ts'
import {WHO_SHARES_AT_HOME} from './testing/who-shares-at-home.ts'
import {HOW_HOT} from './testing/how-hot.ts'
import {EVERYONE} from './testing/everyone.ts'

const ONLY_FLATMATES = 'Only the flatmates who drink tea'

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

async function readIdea(ideaId: string): Promise<Idea> {
  return ideaSchema.parse(
    (
      await app.inject({method: 'GET', url: `/api/ideas/${ideaId}`, cookies})
    ).json()
  )
}

function addQuestion(
  idea: Pick<Idea, 'id' | 'version'>,
  question: {text: string; blocking?: boolean}
): Promise<LightMyRequestResponse> {
  return addQuestionOverHttp(app, cookies, idea, question)
}

function changeQuestion(
  idea: Pick<Idea, 'id' | 'version'>,
  questionId: string,
  change: {method: 'PUT' | 'DELETE'; part: string; payload?: object}
): Promise<LightMyRequestResponse> {
  const url = `/api/ideas/${idea.id}/questions/${questionId}/${change.part}`
  return change.method === 'PUT'
    ? app.inject({
        method: 'PUT',
        url,
        cookies,
        payload: {...change.payload, version: idea.version}
      })
    : app.inject({
        method: 'DELETE',
        url: `${url}?version=${String(idea.version)}`,
        cookies
      })
}

function answerQuestion(
  idea: Pick<Idea, 'id' | 'version'>,
  questionId: string,
  answer: string
): Promise<LightMyRequestResponse> {
  return answerQuestionOverHttp(app, cookies, idea, {questionId, answer})
}

async function captureIdeaAsking(text: string): Promise<{
  idea: Idea
  questionId: string
}> {
  const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
  const idea = ideaSchema.parse((await addQuestion(kettle, {text})).json())
  const [question] = idea.questions
  if (question === undefined) throw new Error('The Question was not added')
  return {idea, questionId: question.id}
}

describe('PUT /api/ideas/:ideaId/questions/:questionId/answer', () => {
  it('answers the Question and records the answer for the Question', async () => {
    const {idea, questionId} = await captureIdeaAsking(WHO_SHARES)

    const response = await answerQuestion(idea, questionId, EVERYONE)

    expect(response.statusCode).toBe(200)
    const answered = ideaSchema.parse(response.json())
    expect(answered.version).toBe(3)
    expect(answered.questions).toEqual([
      {id: questionId, text: WHO_SHARES, blocking: false, answer: EVERYONE}
    ])
    expect(answered.contributions.at(-1)).toMatchObject({
      kind: 'question-answered',
      body: EVERYONE,
      questionId
    })
  })

  it('revises an answer as a new Contribution and keeps the earlier answer in the history', async () => {
    const {idea, questionId} = await captureIdeaAsking(WHO_SHARES)
    const answered = ideaSchema.parse(
      (await answerQuestion(idea, questionId, EVERYONE)).json()
    )

    const response = await answerQuestion(answered, questionId, ONLY_FLATMATES)

    const revised = ideaSchema.parse(response.json())
    expect(revised.questions[0]?.answer).toBe(ONLY_FLATMATES)
    expect(
      revised.contributions
        .filter(({kind}) => kind === 'question-answered')
        .map(({body}) => body)
    ).toEqual([EVERYONE, ONLY_FLATMATES])
  })

  it('changes nothing when the answer is the one it already has', async () => {
    const {idea, questionId} = await captureIdeaAsking(WHO_SHARES)
    const answered = ideaSchema.parse(
      (await answerQuestion(idea, questionId, EVERYONE)).json()
    )

    const response = await answerQuestion(answered, questionId, EVERYONE)

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json())).toEqual(answered)
  })

  it('refuses an empty answer', async () => {
    const {idea, questionId} = await captureIdeaAsking(WHO_SHARES)

    const response = await answerQuestion(idea, questionId, '   ')

    expect(response.statusCode).toBe(400)
  })

  it('refuses an unknown Question as not found', async () => {
    const {idea} = await captureIdeaAsking(WHO_SHARES)

    const response = await answerQuestion(idea, 'no-such-question', EVERYONE)

    expect(response.statusCode).toBe(404)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Question not found'
    })
  })

  it('refuses a Question of another Idea as not found and changes neither', async () => {
    const asking = await captureIdeaAsking(WHO_SHARES)
    const other = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await answerQuestion(other, asking.questionId, EVERYONE)

    expect(response.statusCode).toBe(404)
    expect(await readIdea(asking.idea.id)).toEqual(asking.idea)
    expect(await readIdea(other.id)).toEqual(other)
  })
})

describe('DELETE /api/ideas/:ideaId/questions/:questionId/answer', () => {
  it('reopens an answered Question and keeps the answer it had in the history', async () => {
    const {idea, questionId} = await captureIdeaAsking(WHO_SHARES)
    const answered = ideaSchema.parse(
      (await answerQuestion(idea, questionId, EVERYONE)).json()
    )

    const response = await changeQuestion(answered, questionId, {
      method: 'DELETE',
      part: 'answer'
    })

    expect(response.statusCode).toBe(200)
    const reopened = ideaSchema.parse(response.json())
    expect(reopened.questions[0]?.answer).toBeNull()
    expect(
      reopened.contributions.slice(-2).map(({kind, body}) => ({kind, body}))
    ).toEqual([
      {kind: 'question-answered', body: EVERYONE},
      {kind: 'question-reopened', body: EVERYONE}
    ])
  })

  it('changes nothing when the Question is open already', async () => {
    const {idea, questionId} = await captureIdeaAsking(WHO_SHARES)

    const response = await changeQuestion(idea, questionId, {
      method: 'DELETE',
      part: 'answer'
    })

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json())).toEqual(idea)
  })

  it('refuses a reopen from a version that is no longer current', async () => {
    const {idea, questionId} = await captureIdeaAsking(WHO_SHARES)
    await answerQuestion(idea, questionId, EVERYONE)

    const response = await changeQuestion(idea, questionId, {
      method: 'DELETE',
      part: 'answer'
    })

    expect(response.statusCode).toBe(409)
  })
})

describe('PUT /api/ideas/:ideaId/questions/:questionId/blocking', () => {
  it('marks the Question Blocking and back, recording each change', async () => {
    const {idea, questionId} = await captureIdeaAsking(WHO_SHARES)
    const blocking = ideaSchema.parse(
      (
        await changeQuestion(idea, questionId, {
          method: 'PUT',
          part: 'blocking',
          payload: {blocking: true}
        })
      ).json()
    )

    const response = await changeQuestion(blocking, questionId, {
      method: 'PUT',
      part: 'blocking',
      payload: {blocking: false}
    })

    expect(response.statusCode).toBe(200)
    const notBlocking = ideaSchema.parse(response.json())
    expect(blocking.questions[0]?.blocking).toBe(true)
    expect(notBlocking.questions[0]?.blocking).toBe(false)
    expect(
      notBlocking.contributions
        .slice(-2)
        .map(({kind, body, questionId: about}) => ({kind, body, about}))
    ).toEqual([
      {kind: 'blocking-changed', body: 'blocking', about: questionId},
      {kind: 'blocking-changed', body: 'not-blocking', about: questionId}
    ])
  })

  it('changes nothing when the Question already has that flag', async () => {
    const {idea, questionId} = await captureIdeaAsking(WHO_SHARES)

    const response = await changeQuestion(idea, questionId, {
      method: 'PUT',
      part: 'blocking',
      payload: {blocking: false}
    })

    expect(ideaSchema.parse(response.json())).toEqual(idea)
  })
})

describe('PUT /api/ideas/:ideaId/questions/:questionId/text', () => {
  it('rewrites the Question, keeping its answer, and records the new text', async () => {
    const {idea, questionId} = await captureIdeaAsking(WHO_SHARES)
    const answered = ideaSchema.parse(
      (await answerQuestion(idea, questionId, EVERYONE)).json()
    )

    const response = await changeQuestion(answered, questionId, {
      method: 'PUT',
      part: 'text',
      payload: {text: WHO_SHARES_AT_HOME}
    })

    expect(response.statusCode).toBe(200)
    const edited = ideaSchema.parse(response.json())
    expect(edited.questions).toEqual([
      {
        id: questionId,
        text: WHO_SHARES_AT_HOME,
        blocking: false,
        answer: EVERYONE
      }
    ])
    expect(edited.contributions.at(-1)).toMatchObject({
      kind: 'question-edited',
      body: WHO_SHARES_AT_HOME,
      questionId
    })
  })

  it(`refuses text longer than ${String(QUESTION_TEXT_MAX_LENGTH)} characters`, async () => {
    const {idea, questionId} = await captureIdeaAsking(WHO_SHARES)

    const response = await changeQuestion(idea, questionId, {
      method: 'PUT',
      part: 'text',
      payload: {text: 'a'.repeat(QUESTION_TEXT_MAX_LENGTH + 1)}
    })

    expect(response.statusCode).toBe(400)
  })

  it('changes nothing when the text is the same', async () => {
    const {idea, questionId} = await captureIdeaAsking(WHO_SHARES)

    const response = await changeQuestion(idea, questionId, {
      method: 'PUT',
      part: 'text',
      payload: {text: WHO_SHARES}
    })

    expect(ideaSchema.parse(response.json())).toEqual(idea)
  })
})

describe('POST /api/ideas/:ideaId/questions', () => {
  it('adds an open Question that is not Blocking and records it for the Account', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await addQuestion(kettle, {text: WHO_SHARES})

    expect(response.statusCode).toBe(201)
    const asked = ideaSchema.parse(response.json())
    const [question] = asked.questions
    expect(asked.version).toBe(2)
    expect(question).toMatchObject({
      text: WHO_SHARES,
      blocking: false,
      answer: null
    })
    expect(asked.contributions.at(-1)).toEqual({
      kind: 'question-added',
      body: WHO_SHARES,
      questionId: question?.id,
      assumptionId: null,
      note: null,
      accountId: me.id,
      agentClientId: null
    })
  })

  it('adds a Blocking Question after the ones already asked', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const once = ideaSchema.parse(
      (await addQuestion(kettle, {text: WHO_SHARES})).json()
    )

    const response = await addQuestion(once, {text: HOW_HOT, blocking: true})

    expect(
      ideaSchema
        .parse(response.json())
        .questions.map(({text, blocking}) => ({text, blocking}))
    ).toEqual([
      {text: WHO_SHARES, blocking: false},
      {text: HOW_HOT, blocking: true}
    ])
  })

  it(`refuses Question text longer than ${String(QUESTION_TEXT_MAX_LENGTH)} characters`, async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await addQuestion(kettle, {
      text: 'a'.repeat(QUESTION_TEXT_MAX_LENGTH + 1)
    })

    expect(response.statusCode).toBe(400)
    expect((await readIdea(kettle.id)).questions).toEqual([])
  })

  it('refuses a Question added to a version that is no longer current and changes nothing', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const asked = ideaSchema.parse(
      (await addQuestion(kettle, {text: WHO_SHARES})).json()
    )

    const response = await addQuestion(kettle, {text: HOW_HOT})

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Version conflict'
    })
    expect(await readIdea(kettle.id)).toEqual(asked)
  })

  it('refuses a Question for an unknown Idea as not found', async () => {
    const response = await addQuestion(
      {id: 'no-such-idea', version: 1},
      {text: WHO_SHARES}
    )

    expect(response.statusCode).toBe(404)
  })
})
