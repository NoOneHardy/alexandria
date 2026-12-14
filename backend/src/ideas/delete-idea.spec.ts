import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {createProblemOverHttp} from '../problems/testing/create-problem-over-http.ts'
import {deleteProblemOverHttp} from '../problems/testing/delete-problem-over-http.ts'
import {KETTLE_PROBLEM} from '../problems/testing/kettle-problem.ts'
import {addAssumptionOverHttp} from './testing/add-assumption-over-http.ts'
import {addNoteOverHttp} from './testing/add-note-over-http.ts'
import {addQuestionOverHttp} from './testing/add-question-over-http.ts'
import {captureIdeaOverHttp} from './testing/capture-idea-over-http.ts'
import {deleteIdeaOverHttp} from './testing/delete-idea-over-http.ts'
import {KETTLE_ASSUMPTION} from './testing/kettle-assumption.ts'
import {KETTLE_NOTE} from './testing/kettle-note.ts'
import {KETTLE_QUESTION} from './testing/kettle-question.ts'
import {KETTLE_STATEMENT} from './testing/kettle-statement.ts'
import {linkProblemOverHttp} from './testing/link-problem-over-http.ts'
import {readIdeaOverHttp} from './testing/read-idea-over-http.ts'
import {renameIdeaOverHttp} from './testing/rename-idea-over-http.ts'
import {uniqueTitle} from './testing/unique-title.ts'
import {UNKNOWN_IDEA} from './testing/unknown-idea.ts'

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

function deleteIdea(
  idea: Pick<Idea, 'id' | 'version'>
): Promise<LightMyRequestResponse> {
  return deleteIdeaOverHttp(app, cookies, idea)
}

describe('DELETE /api/ideas/:ideaId', () => {
  it('deletes the Idea', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await deleteIdea(kettle)

    expect(response.statusCode).toBe(204)
    const read = await app.inject({
      method: 'GET',
      url: `/api/ideas/${kettle.id}`,
      cookies
    })
    expect(read.statusCode).toBe(404)
  })

  it('deletes the Idea with its Contributions, Questions and Assumptions, and unlinks its Problems', async () => {
    const coldTea = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    let kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    kettle = ideaSchema.parse(
      (await linkProblemOverHttp(app, cookies, kettle, coldTea.id)).json()
    )
    kettle = ideaSchema.parse(
      (
        await addQuestionOverHttp(app, cookies, kettle, {
          text: KETTLE_QUESTION
        })
      ).json()
    )
    kettle = ideaSchema.parse(
      (
        await addAssumptionOverHttp(app, cookies, kettle, KETTLE_ASSUMPTION)
      ).json()
    )
    kettle = ideaSchema.parse(
      (await addNoteOverHttp(app, cookies, kettle, KETTLE_NOTE)).json()
    )

    const response = await deleteIdea(kettle)

    expect(response.statusCode).toBe(204)
    const problemDeletion = await deleteProblemOverHttp(
      app,
      cookies,
      coldTea.id
    )
    expect(problemDeletion.statusCode).toBe(204)
  })

  it('refuses a deletion from a version that is no longer current and keeps the Idea', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const renamed = ideaSchema.parse(
      (await renameIdeaOverHttp(app, cookies, kettle, uniqueTitle())).json()
    )

    const response = await deleteIdea(kettle)

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Version conflict'
    })
    expect(await readIdeaOverHttp(app, cookies, kettle.id)).toEqual(renamed)
  })

  it('refuses an unknown Idea as not found', async () => {
    const response = await deleteIdea(UNKNOWN_IDEA)

    expect(response.statusCode).toBe(404)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Idea not found'
    })
  })
})
