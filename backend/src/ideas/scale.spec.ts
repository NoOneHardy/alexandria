import {accountSchema} from '@alexandria/common/account-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {captureIdeaOverHttp} from './testing/capture-idea-over-http.ts'
import {setScaleOverHttp} from './testing/set-scale-over-http.ts'
import {KETTLE_STATEMENT} from './testing/kettle-statement.ts'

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

function setScale(
  idea: Pick<Idea, 'id' | 'version'>,
  scale: string
): Promise<LightMyRequestResponse> {
  return setScaleOverHttp(app, cookies, idea, scale)
}

async function readIdea(ideaId: string): Promise<Idea> {
  return ideaSchema.parse(
    (
      await app.inject({method: 'GET', url: `/api/ideas/${ideaId}`, cookies})
    ).json()
  )
}

describe('PUT /api/ideas/:ideaId/scale', () => {
  it('sets the Scale and records it for the Account', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await setScale(kettle, 'small')

    expect(response.statusCode).toBe(200)
    const small = ideaSchema.parse(response.json())
    expect(small).toMatchObject({scale: 'small', version: 2})
    expect(small.contributions.at(-1)).toEqual({
      kind: 'scale-set',
      body: 'small',
      questionId: null,
      assumptionId: null,
      note: null,
      accountId: me.id,
      agentClientId: null
    })
  })

  it('changes the Scale and records each change', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const small = ideaSchema.parse((await setScale(kettle, 'small')).json())

    const response = await setScale(small, 'large')

    const large = ideaSchema.parse(response.json())
    expect(large.scale).toBe('large')
    expect(
      large.contributions
        .filter(({kind}) => kind === 'scale-set')
        .map(({body}) => body)
    ).toEqual(['small', 'large'])
  })

  it('changes nothing when the Scale is already set to it', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const small = ideaSchema.parse((await setScale(kettle, 'small')).json())

    const response = await setScale(small, 'small')

    expect(ideaSchema.parse(response.json())).toEqual(small)
  })

  it('refuses a Scale other than Small or Large as a bad request', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await setScale(kettle, 'medium')

    expect(response.statusCode).toBe(400)
    expect(await readIdea(kettle.id)).toEqual(kettle)
  })

  it('refuses a Scale from a version that is no longer current and changes nothing', async () => {
    const kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const small = ideaSchema.parse((await setScale(kettle, 'small')).json())

    const response = await setScale(kettle, 'large')

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Version conflict'
    })
    expect(await readIdea(kettle.id)).toEqual(small)
  })
})
