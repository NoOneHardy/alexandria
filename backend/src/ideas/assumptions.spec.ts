import {accountSchema} from '@alexandria/common/account-schema'
import {ASSUMPTION_NOTE_MAX_LENGTH} from '@alexandria/common/assumption-note-max-length'
import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {KETTLE_PROBLEM} from '../problems/testing/kettle-problem.ts'
import {createProblemOverHttp} from '../problems/testing/create-problem-over-http.ts'
import {buildContribution} from './testing/build-contribution.ts'
import {addAssumptionOverHttp} from './testing/add-assumption-over-http.ts'
import {captureIdeaOverHttp} from './testing/capture-idea-over-http.ts'
import {moveStageOverHttp} from './testing/move-stage-over-http.ts'
import {readIdeaOverHttp} from './testing/read-idea-over-http.ts'
import {linkProblemOverHttp} from './testing/link-problem-over-http.ts'
import {setScaleOverHttp} from './testing/set-scale-over-http.ts'
import {KETTLE_ASSUMPTION} from './testing/kettle-assumption.ts'
import {KETTLE_REFUTING_NOTE} from './testing/kettle-refuting-note.ts'
import {KETTLE_STATEMENT} from './testing/kettle-statement.ts'
import {REWORDED_KETTLE_ASSUMPTION} from './testing/reworded-kettle-assumption.ts'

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

function readIdea(ideaId: string): Promise<Idea> {
  return readIdeaOverHttp(app, cookies, ideaId)
}

function moveStage(
  idea: Pick<Idea, 'id' | 'version'>,
  stage: string
): Promise<LightMyRequestResponse> {
  return moveStageOverHttp(app, cookies, idea, stage)
}

async function captureIdeaAssuming(text: string): Promise<{
  idea: Idea
  assumptionId: string
}> {
  const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
  const idea = ideaSchema.parse(
    (await addAssumptionOverHttp(app, cookies, kettle, text)).json()
  )
  const [assumption] = idea.assumptions
  if (assumption === undefined) throw new Error('The Assumption was not added')
  return {idea, assumptionId: assumption.id}
}

function changeAssumption(
  idea: Pick<Idea, 'id' | 'version'>,
  assumptionId: string,
  part: 'state' | 'text',
  payload: object
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'PUT',
    url: `/api/ideas/${idea.id}/assumptions/${assumptionId}/${part}`,
    cookies,
    payload: {...payload, version: idea.version}
  })
}

describe('PUT /api/ideas/:ideaId/assumptions/:assumptionId/state', () => {
  it('marks the Assumption Refuted with a note and records both for the Assumption', async () => {
    const {idea, assumptionId} = await captureIdeaAssuming(KETTLE_ASSUMPTION)

    const response = await changeAssumption(idea, assumptionId, 'state', {
      state: 'refuted',
      note: KETTLE_REFUTING_NOTE
    })

    expect(response.statusCode).toBe(200)
    const refuted = ideaSchema.parse(response.json())
    expect(refuted.version).toBe(3)
    expect(refuted.assumptions).toEqual([
      {
        id: assumptionId,
        text: KETTLE_ASSUMPTION,
        state: 'refuted',
        note: KETTLE_REFUTING_NOTE
      }
    ])
    expect(refuted.contributions.at(-1)).toMatchObject({
      kind: 'assumption-state-changed',
      body: 'refuted',
      assumptionId,
      note: KETTLE_REFUTING_NOTE
    })
  })

  it('marks the Assumption Confirmed without a note and drops the note it had', async () => {
    const {idea, assumptionId} = await captureIdeaAssuming(KETTLE_ASSUMPTION)
    const refuted = ideaSchema.parse(
      (
        await changeAssumption(idea, assumptionId, 'state', {
          state: 'refuted',
          note: KETTLE_REFUTING_NOTE
        })
      ).json()
    )

    const response = await changeAssumption(refuted, assumptionId, 'state', {
      state: 'confirmed'
    })

    const confirmed = ideaSchema.parse(response.json())
    expect(confirmed.assumptions[0]).toMatchObject({
      state: 'confirmed',
      note: null
    })
    expect(confirmed.contributions.at(-1)).toMatchObject({
      kind: 'assumption-state-changed',
      body: 'confirmed',
      note: null
    })
  })

  it('records a note given without a new state as a changed note, not a changed state', async () => {
    const {idea, assumptionId} = await captureIdeaAssuming(KETTLE_ASSUMPTION)

    const response = await changeAssumption(idea, assumptionId, 'state', {
      state: 'untested',
      note: KETTLE_REFUTING_NOTE
    })

    const noted = ideaSchema.parse(response.json())
    expect(noted.assumptions[0]).toMatchObject({
      state: 'untested',
      note: KETTLE_REFUTING_NOTE
    })
    expect(noted.contributions.at(-1)).toMatchObject({
      kind: 'assumption-note-changed',
      body: 'untested',
      assumptionId,
      note: KETTLE_REFUTING_NOTE
    })
  })

  it('records clearing the note under an unchanged state as a changed note', async () => {
    const {idea, assumptionId} = await captureIdeaAssuming(KETTLE_ASSUMPTION)
    const refuted = ideaSchema.parse(
      (
        await changeAssumption(idea, assumptionId, 'state', {
          state: 'refuted',
          note: KETTLE_REFUTING_NOTE
        })
      ).json()
    )

    const response = await changeAssumption(refuted, assumptionId, 'state', {
      state: 'refuted'
    })

    const cleared = ideaSchema.parse(response.json())
    expect(cleared.assumptions[0]?.note).toBeNull()
    expect(cleared.contributions.at(-1)).toMatchObject({
      kind: 'assumption-note-changed',
      body: 'refuted',
      note: null
    })
  })

  it('changes nothing when the state and note are the ones it has', async () => {
    const {idea, assumptionId} = await captureIdeaAssuming(KETTLE_ASSUMPTION)

    const response = await changeAssumption(idea, assumptionId, 'state', {
      state: 'untested'
    })

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json())).toEqual(idea)
  })

  it('refuses a state that is not Untested, Confirmed or Refuted', async () => {
    const {idea, assumptionId} = await captureIdeaAssuming(KETTLE_ASSUMPTION)

    const response = await changeAssumption(idea, assumptionId, 'state', {
      state: 'doubtful'
    })

    expect(response.statusCode).toBe(400)
  })

  it(`refuses a note longer than ${String(ASSUMPTION_NOTE_MAX_LENGTH)} characters`, async () => {
    const {idea, assumptionId} = await captureIdeaAssuming(KETTLE_ASSUMPTION)

    const response = await changeAssumption(idea, assumptionId, 'state', {
      state: 'refuted',
      note: 'a'.repeat(ASSUMPTION_NOTE_MAX_LENGTH + 1)
    })

    expect(response.statusCode).toBe(400)
  })

  it('refuses an unknown Assumption as not found', async () => {
    const {idea} = await captureIdeaAssuming(KETTLE_ASSUMPTION)

    const response = await changeAssumption(
      idea,
      'no-such-assumption',
      'state',
      {
        state: 'refuted'
      }
    )

    expect(response.statusCode).toBe(404)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Assumption not found'
    })
  })

  it('refuses an Assumption of another Idea as not found and changes neither', async () => {
    const assuming = await captureIdeaAssuming(KETTLE_ASSUMPTION)
    const other = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await changeAssumption(
      other,
      assuming.assumptionId,
      'state',
      {state: 'refuted'}
    )

    expect(response.statusCode).toBe(404)
    expect(await readIdea(assuming.idea.id)).toEqual(assuming.idea)
    expect(await readIdea(other.id)).toEqual(other)
  })

  it('refuses a change from a version that is no longer current and changes nothing', async () => {
    const {idea, assumptionId} = await captureIdeaAssuming(KETTLE_ASSUMPTION)
    const confirmed = ideaSchema.parse(
      (
        await changeAssumption(idea, assumptionId, 'state', {
          state: 'confirmed'
        })
      ).json()
    )

    const response = await changeAssumption(idea, assumptionId, 'state', {
      state: 'refuted'
    })

    expect(response.statusCode).toBe(409)
    expect(await readIdea(idea.id)).toEqual(confirmed)
  })

  it('lets an Idea with a Refuted Assumption move on to Explored and Shaped', async () => {
    const {idea, assumptionId} = await captureIdeaAssuming(KETTLE_ASSUMPTION)
    const refuted = ideaSchema.parse(
      (
        await changeAssumption(idea, assumptionId, 'state', {
          state: 'refuted'
        })
      ).json()
    )
    const cold = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    const linked = ideaSchema.parse(
      (await linkProblemOverHttp(app, cookies, refuted, cold.id)).json()
    )
    const explored = ideaSchema.parse(
      (await moveStage(linked, 'explored')).json()
    )
    const scaled = ideaSchema.parse(
      (await setScaleOverHttp(app, cookies, explored, 'small')).json()
    )

    const response = await moveStage(scaled, 'shaped')

    expect(explored.stage).toBe('explored')
    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json())).toMatchObject({
      stage: 'shaped',
      missingRequirements: ['first-step']
    })
  })
})

describe('PUT /api/ideas/:ideaId/assumptions/:assumptionId/text', () => {
  it('rewrites the Assumption, keeping its state and note, and records the new text', async () => {
    const {idea, assumptionId} = await captureIdeaAssuming(KETTLE_ASSUMPTION)
    const refuted = ideaSchema.parse(
      (
        await changeAssumption(idea, assumptionId, 'state', {
          state: 'refuted',
          note: KETTLE_REFUTING_NOTE
        })
      ).json()
    )

    const response = await changeAssumption(refuted, assumptionId, 'text', {
      text: REWORDED_KETTLE_ASSUMPTION
    })

    expect(response.statusCode).toBe(200)
    const edited = ideaSchema.parse(response.json())
    expect(edited.assumptions).toEqual([
      {
        id: assumptionId,
        text: REWORDED_KETTLE_ASSUMPTION,
        state: 'refuted',
        note: KETTLE_REFUTING_NOTE
      }
    ])
    expect(edited.contributions.at(-1)).toMatchObject({
      kind: 'assumption-edited',
      body: REWORDED_KETTLE_ASSUMPTION,
      assumptionId,
      note: null
    })
  })

  it(`refuses text longer than ${String(ASSUMPTION_TEXT_MAX_LENGTH)} characters`, async () => {
    const {idea, assumptionId} = await captureIdeaAssuming(KETTLE_ASSUMPTION)

    const response = await changeAssumption(idea, assumptionId, 'text', {
      text: 'a'.repeat(ASSUMPTION_TEXT_MAX_LENGTH + 1)
    })

    expect(response.statusCode).toBe(400)
  })

  it('changes nothing when the text is the same', async () => {
    const {idea, assumptionId} = await captureIdeaAssuming(KETTLE_ASSUMPTION)

    const response = await changeAssumption(idea, assumptionId, 'text', {
      text: KETTLE_ASSUMPTION
    })

    expect(ideaSchema.parse(response.json())).toEqual(idea)
  })
})

describe('POST /api/ideas/:ideaId/assumptions', () => {
  it('adds an Untested Assumption and records it for the Account', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await addAssumptionOverHttp(
      app,
      cookies,
      kettle,
      KETTLE_ASSUMPTION
    )

    expect(response.statusCode).toBe(201)
    const assuming = ideaSchema.parse(response.json())
    const [assumption] = assuming.assumptions
    if (assumption === undefined) {
      throw new Error('The Assumption was not added')
    }
    expect(assuming.version).toBe(2)
    expect(assumption).toMatchObject({
      text: KETTLE_ASSUMPTION,
      state: 'untested',
      note: null
    })
    expect(assuming.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'assumption-added',
        body: KETTLE_ASSUMPTION,
        assumptionId: assumption.id,
        accountId: me.id
      })
    )
  })

  it(`refuses Assumption text longer than ${String(ASSUMPTION_TEXT_MAX_LENGTH)} characters`, async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await addAssumptionOverHttp(
      app,
      cookies,
      kettle,
      'a'.repeat(ASSUMPTION_TEXT_MAX_LENGTH + 1)
    )

    expect(response.statusCode).toBe(400)
    expect((await readIdea(kettle.id)).assumptions).toEqual([])
  })

  it('refuses an Assumption added to a version that is no longer current', async () => {
    const {idea} = await captureIdeaAssuming(KETTLE_ASSUMPTION)

    const response = await addAssumptionOverHttp(
      app,
      cookies,
      {id: idea.id, version: 1},
      REWORDED_KETTLE_ASSUMPTION
    )

    expect(response.statusCode).toBe(409)
    expect(await readIdea(idea.id)).toEqual(idea)
  })
})
