import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {accountSchema} from '@alexandria/common/account-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import {ideaTitleTakenSchema} from '@alexandria/common/idea-title-taken-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {buildContribution} from './testing/build-contribution.ts'
import {captureIdeaOverHttp} from './testing/capture-idea-over-http.ts'
import {readIdeaOverHttp} from './testing/read-idea-over-http.ts'
import {renameIdeaOverHttp} from './testing/rename-idea-over-http.ts'
import {shelveIdeaOverHttp} from './testing/shelve-idea-over-http.ts'
import {KETTLE_STATEMENT} from './testing/kettle-statement.ts'
import {KETTLE_TITLE} from './testing/kettle-title.ts'
import {RENAMED_KETTLE_TITLE} from './testing/renamed-kettle-title.ts'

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

function capture(payload: object): Promise<LightMyRequestResponse> {
  return app.inject({method: 'POST', url: '/api/ideas', cookies, payload})
}

async function listIdeas(): Promise<Idea[]> {
  return ideaSchema
    .array()
    .parse(
      (await app.inject({method: 'GET', url: '/api/ideas', cookies})).json()
    )
}

describe('POST /api/ideas with a Title', () => {
  it('captures the Title without the whitespace around it', async () => {
    const response = await capture({
      title: `  ${KETTLE_TITLE} `,
      coreStatement: KETTLE_STATEMENT,
      ideaType: 'software'
    })

    expect(response.statusCode).toBe(201)
    expect(ideaSchema.parse(response.json())).toMatchObject({
      title: KETTLE_TITLE,
      coreStatement: KETTLE_STATEMENT
    })
  })

  it('captures a Title sent over several lines on one line, each run of line breaks as one space', async () => {
    const response = await capture({
      title: 'Tea-minded\r\n\nkettle',
      coreStatement: KETTLE_STATEMENT,
      ideaType: 'software'
    })

    expect(response.statusCode).toBe(201)
    expect(ideaSchema.parse(response.json()).title).toBe(KETTLE_TITLE)
  })

  it(`accepts a Title of ${String(TITLE_MAX_LENGTH)} characters once its line breaks are folded`, async () => {
    const response = await capture({
      title: `${'x'.repeat(TITLE_MAX_LENGTH / 2)}\r\n${'x'.repeat(TITLE_MAX_LENGTH / 2 - 1)}`,
      coreStatement: KETTLE_STATEMENT,
      ideaType: 'software'
    })

    expect(response.statusCode).toBe(201)
  })

  it.each([
    ['without a Title', {}],
    ['with a blank Title', {title: '   '}],
    [
      `with a Title over ${String(TITLE_MAX_LENGTH)} characters`,
      {title: 'x'.repeat(TITLE_MAX_LENGTH + 1)}
    ]
  ])('refuses a capture %s as a bad request', async (_case, title) => {
    const response = await capture({
      ...title,
      coreStatement: KETTLE_STATEMENT,
      ideaType: 'other'
    })

    expect(response.statusCode).toBe(400)
    expect(problemDetailsSchema.parse(response.json()).status).toBe(400)
  })

  it(`accepts a Title of exactly ${String(TITLE_MAX_LENGTH)} characters`, async () => {
    const response = await capture({
      title: 'x'.repeat(TITLE_MAX_LENGTH),
      coreStatement: KETTLE_STATEMENT,
      ideaType: 'software'
    })

    expect(response.statusCode).toBe(201)
  })

  it('refuses a Title another Idea holds, in any case, naming that Idea', async () => {
    const kettle = ideaSchema.parse(
      (
        await capture({
          title: KETTLE_TITLE,
          coreStatement: KETTLE_STATEMENT,
          ideaType: 'software'
        })
      ).json()
    )

    const response = await capture({
      title: KETTLE_TITLE.toUpperCase(),
      coreStatement: 'A stray thought about tea',
      ideaType: 'other'
    })

    expect(response.statusCode).toBe(409)
    expect(response.headers['content-type']).toMatch(
      /^application\/problem\+json/
    )
    expect(ideaTitleTakenSchema.parse(response.json())).toMatchObject({
      status: 409,
      ideaId: kettle.id
    })
    expect(await listIdeas()).toEqual([kettle])
  })

  it.each([
    ['the same', 'Äpfel'],
    ['one in another case', 'äpfel'],
    ['one with its umlaut typed as two characters', 'A\u0308pfel']
  ])(
    'refuses a taken Title that starts with an umlaut: %s',
    async (_case, title) => {
      const apples = await captureIdeaOverHttp(
        app,
        cookies,
        KETTLE_STATEMENT,
        'Äpfel'
      )

      const response = await capture({
        title,
        coreStatement: 'A stray thought about apples',
        ideaType: 'other'
      })

      expect(response.statusCode).toBe(409)
      expect(ideaTitleTakenSchema.parse(response.json()).ideaId).toBe(apples.id)
    }
  )
})

describe('PUT /api/ideas/:ideaId/title', () => {
  function rename(
    idea: Pick<Idea, 'id' | 'version'>,
    title: string
  ): Promise<LightMyRequestResponse> {
    return renameIdeaOverHttp(app, cookies, idea, title)
  }

  function captureKettle(): Promise<Idea> {
    return captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT, KETTLE_TITLE)
  }

  it('renames the Idea and records the old and new Title for the Account', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const kettle = await captureKettle()

    const response = await rename(kettle, ` ${RENAMED_KETTLE_TITLE}  `)

    expect(response.statusCode).toBe(200)
    const renamed = ideaSchema.parse(response.json())
    expect(renamed).toMatchObject({
      title: RENAMED_KETTLE_TITLE,
      coreStatement: KETTLE_STATEMENT,
      version: 2
    })
    expect(renamed.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'title-changed',
        body: RENAMED_KETTLE_TITLE,
        previousBody: KETTLE_TITLE,
        accountId: me.id
      })
    )
  })

  it('renames to a Title sent over several lines on one line', async () => {
    const kettle = await captureKettle()

    const response = await rename(kettle, 'Remembering\nkettle')

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json()).title).toBe(RENAMED_KETTLE_TITLE)
  })

  it('changes nothing when the Idea already has the Title', async () => {
    const kettle = await captureKettle()

    const response = await rename(kettle, KETTLE_TITLE)

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json())).toEqual(kettle)
  })

  it('changes only the case of its own Title and records it', async () => {
    const kettle = await captureKettle()

    const response = await rename(kettle, KETTLE_TITLE.toLowerCase())

    expect(response.statusCode).toBe(200)
    const renamed = ideaSchema.parse(response.json())
    expect(renamed.title).toBe(KETTLE_TITLE.toLowerCase())
    expect(renamed.contributions.at(-1)).toMatchObject({
      kind: 'title-changed',
      body: KETTLE_TITLE.toLowerCase(),
      previousBody: KETTLE_TITLE
    })
  })

  it('refuses a Title another Idea holds, in any case, naming that Idea and changing nothing', async () => {
    const kettle = await captureKettle()
    const rain = await captureIdeaOverHttp(app, cookies, 'A stray thought')

    const response = await rename(rain, KETTLE_TITLE.toUpperCase())

    expect(response.statusCode).toBe(409)
    expect(ideaTitleTakenSchema.parse(response.json())).toMatchObject({
      status: 409,
      ideaId: kettle.id
    })
    expect(await readIdeaOverHttp(app, cookies, rain.id)).toEqual(rain)
  })

  it('refuses a Title another Idea holds with an umlaut in the other case', async () => {
    const apples = await captureIdeaOverHttp(
      app,
      cookies,
      KETTLE_STATEMENT,
      'Äpfel'
    )
    const rain = await captureIdeaOverHttp(app, cookies, 'A stray thought')

    const response = await rename(rain, 'äpfel')

    expect(response.statusCode).toBe(409)
    expect(ideaTitleTakenSchema.parse(response.json()).ideaId).toBe(apples.id)
  })

  it.each([
    ['a blank Title', '   '],
    [
      `a Title over ${String(TITLE_MAX_LENGTH)} characters`,
      'x'.repeat(TITLE_MAX_LENGTH + 1)
    ]
  ])(
    'refuses %s as a bad request and changes nothing',
    async (_case, title) => {
      const kettle = await captureKettle()

      const response = await rename(kettle, title)

      expect(response.statusCode).toBe(400)
      expect(await readIdeaOverHttp(app, cookies, kettle.id)).toEqual(kettle)
    }
  )

  it('refuses a rename from a version that is no longer current, as a version conflict', async () => {
    const kettle = await captureKettle()
    await rename(kettle, RENAMED_KETTLE_TITLE)

    const response = await rename(kettle, 'Third kettle name')

    expect(response.statusCode).toBe(409)
    const problem = problemDetailsSchema.parse(response.json())
    expect(problem).toMatchObject({
      type: 'about:blank',
      title: 'Version conflict'
    })
    expect((await readIdeaOverHttp(app, cookies, kettle.id)).title).toBe(
      RENAMED_KETTLE_TITLE
    )
  })

  it('renames a Shelved Idea', async () => {
    const kettle = await captureKettle()
    const shelved = ideaSchema.parse(
      (await shelveIdeaOverHttp(app, cookies, kettle)).json()
    )

    const response = await rename(shelved, RENAMED_KETTLE_TITLE)

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json())).toMatchObject({
      title: RENAMED_KETTLE_TITLE,
      stage: 'shelved'
    })
  })

  it('renames an Other Idea', async () => {
    const rain = ideaSchema.parse(
      (
        await capture({
          title: 'Rain',
          coreStatement: 'A stray thought about rain',
          ideaType: 'other'
        })
      ).json()
    )

    const response = await rename(rain, 'Rainy days')

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json()).title).toBe('Rainy days')
  })

  it('refuses an unknown Idea as not found', async () => {
    const response = await rename(
      {id: 'no-such-idea', version: 1},
      RENAMED_KETTLE_TITLE
    )

    expect(response.statusCode).toBe(404)
  })
})
