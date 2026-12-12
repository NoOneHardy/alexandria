import {ideaSchema} from '@alexandria/common/idea-schema'
import {NOTE_TEXT_MAX_LENGTH} from '@alexandria/common/note-text-max-length'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {addNoteOverHttp} from './testing/add-note-over-http.ts'
import {captureIdeaOverHttp} from './testing/capture-idea-over-http.ts'
import {captureReadyIdeaOverHttp} from './testing/capture-ready-idea-over-http.ts'
import {graduateIdeaOverHttp} from './testing/graduate-idea-over-http.ts'
import {KETTLE_NOTE} from './testing/kettle-note.ts'
import {KETTLE_REPOSITORY_LINK} from './testing/kettle-repository-link.ts'
import {KETTLE_STATEMENT} from './testing/kettle-statement.ts'
import {readIdeaOverHttp} from './testing/read-idea-over-http.ts'
import {SECOND_KETTLE_NOTE} from './testing/second-kettle-note.ts'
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

describe('POST /api/ideas/:ideaId/notes', () => {
  it('adds the note as a Contribution with its Account and time', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const before = Date.now()

    const response = await addNoteOverHttp(app, cookies, kettle, KETTLE_NOTE)

    expect(response.statusCode).toBe(201)
    const noted = ideaSchema.parse(response.json())
    expect(noted.version).toBe(kettle.version + 1)
    const note = noted.contributions.at(-1)
    expect(note).toMatchObject({
      kind: 'note',
      body: KETTLE_NOTE,
      accountName: 'Ada Lovelace',
      agentClientId: null,
      agentName: null
    })
    const notedAt = Date.parse(note?.createdAt ?? '')
    expect(notedAt).toBeGreaterThanOrEqual(before)
    expect(notedAt).toBeLessThanOrEqual(Date.now())
  })

  it('lists the Contributions in the order they were made', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const noted = ideaSchema.parse(
      (await addNoteOverHttp(app, cookies, kettle, KETTLE_NOTE)).json()
    )

    const response = await addNoteOverHttp(
      app,
      cookies,
      noted,
      SECOND_KETTLE_NOTE
    )

    const {contributions} = ideaSchema.parse(response.json())
    expect(contributions.map(({kind, body}) => ({kind, body}))).toEqual([
      {kind: 'captured', body: KETTLE_STATEMENT},
      {kind: 'note', body: KETTLE_NOTE},
      {kind: 'note', body: SECOND_KETTLE_NOTE}
    ])
    const times = contributions.map(({createdAt}) =>
      Date.parse(createdAt ?? '')
    )
    expect(times).toEqual([...times].sort((a, b) => a - b))
  })

  it('accepts a note on a Graduated Idea', async () => {
    const ready = await captureReadyIdeaOverHttp(app, cookies)
    const graduated = ideaSchema.parse(
      (
        await graduateIdeaOverHttp(app, cookies, ready, KETTLE_REPOSITORY_LINK)
      ).json()
    )

    const response = await addNoteOverHttp(app, cookies, graduated, KETTLE_NOTE)

    expect(response.statusCode).toBe(201)
    expect(
      ideaSchema.parse(response.json()).contributions.at(-1)
    ).toMatchObject({kind: 'note', body: KETTLE_NOTE})
  })

  it(`accepts a note of ${String(NOTE_TEXT_MAX_LENGTH)} characters and refuses a longer one`, async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const longest = 'a'.repeat(NOTE_TEXT_MAX_LENGTH)

    const accepted = await addNoteOverHttp(app, cookies, kettle, longest)
    const refused = await addNoteOverHttp(
      app,
      cookies,
      ideaSchema.parse(accepted.json()),
      `${longest}a`
    )

    expect(accepted.statusCode).toBe(201)
    expect(refused.statusCode).toBe(400)
    expect(problemDetailsSchema.parse(refused.json()).status).toBe(400)
  })

  it('refuses a blank note', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await addNoteOverHttp(app, cookies, kettle, '   ')

    expect(response.statusCode).toBe(400)
  })

  it('refuses a note against a stale version and records nothing', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    await addNoteOverHttp(app, cookies, kettle, KETTLE_NOTE)

    const response = await addNoteOverHttp(
      app,
      cookies,
      kettle,
      SECOND_KETTLE_NOTE
    )

    expect(response.statusCode).toBe(409)
    const current = await readIdeaOverHttp(app, cookies, kettle.id)
    expect(current.contributions.map(({body}) => body)).not.toContain(
      SECOND_KETTLE_NOTE
    )
  })

  it('refuses a note on an unknown Idea as not found', async () => {
    const response = await addNoteOverHttp(
      app,
      cookies,
      UNKNOWN_IDEA,
      KETTLE_NOTE
    )

    expect(response.statusCode).toBe(404)
  })
})
