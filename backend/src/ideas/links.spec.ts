import {accountSchema} from '@alexandria/common/account-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {LinkType} from '@alexandria/common/link-type-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {addLinkOverHttp} from './testing/add-link-over-http.ts'
import {buildContribution} from './testing/build-contribution.ts'
import {captureIdeaOverHttp} from './testing/capture-idea-over-http.ts'
import {captureReadyIdeaOverHttp} from './testing/capture-ready-idea-over-http.ts'
import {deleteIdeaOverHttp} from './testing/delete-idea-over-http.ts'
import {graduateIdeaOverHttp} from './testing/graduate-idea-over-http.ts'
import {KETTLE_REPOSITORY_LINK} from './testing/kettle-repository-link.ts'
import {KETTLE_STATEMENT} from './testing/kettle-statement.ts'
import {readIdeaOverHttp} from './testing/read-idea-over-http.ts'
import {removeLinkOverHttp} from './testing/remove-link-over-http.ts'
import {renameIdeaOverHttp} from './testing/rename-idea-over-http.ts'
import {shelveIdeaOverHttp} from './testing/shelve-idea-over-http.ts'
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

function captureIdea(): Promise<Idea> {
  return captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
}

function readIdea({id}: Pick<Idea, 'id'>): Promise<Idea> {
  return readIdeaOverHttp(app, cookies, id)
}

async function addLink(idea: Idea, type: LinkType, to: Idea): Promise<Idea> {
  const response = await addLinkOverHttp(app, cookies, idea, {
    type,
    linkedIdeaId: to.id
  })
  expect(response.statusCode).toBe(201)
  return ideaSchema.parse(response.json())
}

function readLinks({links}: Idea) {
  return links.map(({relationship, linkedIdea}) => ({relationship, linkedIdea}))
}

function readOnlyLinkId({links}: Idea): string {
  const [link, ...others] = links
  if (link === undefined || others.length > 0) {
    throw new Error('The Idea does not have exactly one Link')
  }
  return link.id
}

describe('POST /api/ideas/:ideaId/links', () => {
  it('gives the other Idea the Relationship Built On By for Builds On', async () => {
    const kettle = await captureIdea()
    const teapot = await captureIdea()

    const linkedKettle = await addLink(kettle, 'builds-on', teapot)

    expect(readLinks(linkedKettle)).toEqual([
      {
        relationship: 'builds-on',
        linkedIdea: {id: teapot.id, title: teapot.title}
      }
    ])
    expect(readLinks(await readIdea(teapot))).toEqual([
      {
        relationship: 'built-on-by',
        linkedIdea: {id: kettle.id, title: kettle.title}
      }
    ])
  })

  it.each(['alternative-to', 'conflicts-with'] as const)(
    'gives both Ideas the same Relationship for %s, as one Link',
    async (type) => {
      const kettle = await captureIdea()
      const teapot = await captureIdea()

      const linkedKettle = await addLink(kettle, type, teapot)

      const linkedTeapot = await readIdea(teapot)
      expect(readLinks(linkedKettle)).toEqual([
        {relationship: type, linkedIdea: {id: teapot.id, title: teapot.title}}
      ])
      expect(readLinks(linkedTeapot)).toEqual([
        {relationship: type, linkedIdea: {id: kettle.id, title: kettle.title}}
      ])
      expect(readOnlyLinkId(linkedTeapot)).toBe(readOnlyLinkId(linkedKettle))
    }
  )

  it('records a Contribution naming the other Idea on both and moves both to the next version', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const kettle = await captureIdea()
    const teapot = await captureIdea()

    const linkedKettle = await addLink(kettle, 'builds-on', teapot)

    const linkedTeapot = await readIdea(teapot)
    expect(linkedKettle.version).toBe(kettle.version + 1)
    expect(linkedTeapot.version).toBe(teapot.version + 1)
    expect(linkedKettle.contributions.slice(1)).toEqual([
      buildContribution({
        kind: 'link-added',
        body: teapot.title,
        linkRelationship: 'builds-on',
        accountId: me.id
      })
    ])
    expect(linkedTeapot.contributions.slice(1)).toEqual([
      buildContribution({
        kind: 'link-added',
        body: kettle.title,
        linkRelationship: 'built-on-by',
        accountId: me.id
      })
    ])
  })

  it('links two Ideas with several types, and both ways round with Builds On', async () => {
    const kettle = await captureIdea()
    const teapot = await captureIdea()

    const linkedKettle = await addLink(
      await addLink(kettle, 'builds-on', teapot),
      'conflicts-with',
      teapot
    )
    await addLink(await readIdea(teapot), 'builds-on', linkedKettle)

    expect(
      (await readIdea(kettle)).links.map(({relationship}) => relationship)
    ).toEqual(['builds-on', 'conflicts-with', 'built-on-by'])
  })

  it('links Other, Shelved and Graduated Ideas', async () => {
    const stray = await captureIdeaOverHttp(
      app,
      cookies,
      KETTLE_STATEMENT,
      uniqueTitle(),
      'other'
    )
    const shelved = ideaSchema.parse(
      (await shelveIdeaOverHttp(app, cookies, await captureIdea())).json()
    )
    const graduated = ideaSchema.parse(
      (
        await graduateIdeaOverHttp(
          app,
          cookies,
          await captureReadyIdeaOverHttp(app, cookies),
          KETTLE_REPOSITORY_LINK
        )
      ).json()
    )

    await addLink(stray, 'builds-on', shelved)
    await addLink(await readIdea(shelved), 'alternative-to', graduated)
    await addLink(await readIdea(graduated), 'conflicts-with', stray)

    const linkedIdeas = await Promise.all(
      [stray, shelved, graduated].map(readIdea)
    )
    expect(linkedIdeas.map(({stage, links}) => [stage, links.length])).toEqual([
      [null, 2],
      ['shelved', 2],
      ['graduated', 2]
    ])
  })

  it('shows the current Title of a renamed Idea', async () => {
    const kettle = await captureIdea()
    const teapot = await captureIdea()
    await addLink(kettle, 'builds-on', teapot)
    const title = uniqueTitle()

    await renameIdeaOverHttp(app, cookies, await readIdea(teapot), title)

    expect((await readIdea(kettle)).links).toMatchObject([
      {linkedIdea: {id: teapot.id, title}}
    ])
  })

  it('refuses a Link from an Idea to itself', async () => {
    const kettle = await captureIdea()

    const response = await addLinkOverHttp(app, cookies, kettle, {
      type: 'builds-on',
      linkedIdeaId: kettle.id
    })

    expect(response.statusCode).toBe(400)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Idea linked to itself'
    })
    expect(await readIdea(kettle)).toEqual(kettle)
  })

  it('refuses a Link that already exists and changes neither Idea', async () => {
    const teapot = await captureIdea()
    const linkedKettle = await addLink(await captureIdea(), 'builds-on', teapot)
    const linkedTeapot = await readIdea(teapot)

    const response = await addLinkOverHttp(app, cookies, linkedKettle, {
      type: 'builds-on',
      linkedIdeaId: teapot.id
    })

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Link already exists'
    })
    expect(await readIdea(linkedKettle)).toEqual(linkedKettle)
    expect(await readIdea(teapot)).toEqual(linkedTeapot)
  })

  it.each(['alternative-to', 'conflicts-with'] as const)(
    'refuses the same %s Link added from the other Idea, whichever came first',
    async (type) => {
      const first = await captureIdea()
      const second = await captureIdea()
      const third = await captureIdea()
      await addLink(first, type, second)
      await addLink(third, type, await readIdea(second))

      for (const other of [first, third]) {
        const response = await addLinkOverHttp(
          app,
          cookies,
          await readIdea(second),
          {type, linkedIdeaId: other.id}
        )

        expect(response.statusCode).toBe(409)
        expect(problemDetailsSchema.parse(response.json())).toMatchObject({
          title: 'Link already exists'
        })
      }
    }
  )

  it('refuses a Link from a version that is no longer current and changes neither Idea', async () => {
    const kettle = await captureIdea()
    const teapot = await captureIdea()
    const renamed = ideaSchema.parse(
      (await renameIdeaOverHttp(app, cookies, kettle, uniqueTitle())).json()
    )

    const response = await addLinkOverHttp(app, cookies, kettle, {
      type: 'builds-on',
      linkedIdeaId: teapot.id
    })

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Version conflict'
    })
    expect(await readIdea(kettle)).toEqual(renamed)
    expect(await readIdea(teapot)).toEqual(teapot)
  })

  it('makes a version of the other Idea read before the Link stale', async () => {
    const kettle = await captureIdea()
    const teapot = await captureIdea()
    await addLink(kettle, 'builds-on', teapot)

    const response = await renameIdeaOverHttp(
      app,
      cookies,
      teapot,
      uniqueTitle()
    )

    expect(response.statusCode).toBe(409)
  })

  it('refuses an unknown Idea at either end as not found', async () => {
    const kettle = await captureIdea()

    const responses = [
      await addLinkOverHttp(app, cookies, UNKNOWN_IDEA, {
        type: 'builds-on',
        linkedIdeaId: kettle.id
      }),
      await addLinkOverHttp(app, cookies, kettle, {
        type: 'builds-on',
        linkedIdeaId: UNKNOWN_IDEA.id
      })
    ]

    for (const response of responses) {
      expect(response.statusCode).toBe(404)
      expect(problemDetailsSchema.parse(response.json())).toMatchObject({
        title: 'Idea not found',
        detail: `No Idea has the id ${UNKNOWN_IDEA.id}`
      })
    }
    expect(await readIdea(kettle)).toEqual(kettle)
  })

  it('refuses Merged Into, which only a Merge creates', async () => {
    const kettle = await captureIdea()
    const teapot = await captureIdea()

    const response = await addLinkOverHttp(app, cookies, kettle, {
      type: 'merged-into',
      linkedIdeaId: teapot.id
    })

    expect(response.statusCode).toBe(400)
    expect(await readIdea(kettle)).toEqual(kettle)
  })
})

describe('DELETE /api/ideas/:ideaId/links/:linkId', () => {
  it('removes the Link from both Ideas, records it on both and moves both to the next version', async () => {
    const teapot = await captureIdea()
    const kettle = await addLink(await captureIdea(), 'builds-on', teapot)

    const response = await removeLinkOverHttp(
      app,
      cookies,
      kettle,
      readOnlyLinkId(kettle)
    )

    expect(response.statusCode).toBe(200)
    const unlinkedKettle = ideaSchema.parse(response.json())
    const unlinkedTeapot = await readIdea(teapot)
    expect(unlinkedKettle).toMatchObject({
      version: kettle.version + 1,
      links: []
    })
    expect(unlinkedTeapot).toMatchObject({
      version: teapot.version + 2,
      links: []
    })
    expect(unlinkedKettle.contributions.at(-1)).toMatchObject({
      kind: 'link-removed',
      body: teapot.title,
      linkRelationship: 'builds-on'
    })
    expect(unlinkedTeapot.contributions.at(-1)).toMatchObject({
      kind: 'link-removed',
      body: kettle.title,
      linkRelationship: 'built-on-by'
    })
  })

  it('removes a Link from the Idea it was not added from, after which it can be added again', async () => {
    const kettle = await captureIdea()
    const teapot = await captureIdea()
    await addLink(kettle, 'conflicts-with', teapot)
    const linkedTeapot = await readIdea(teapot)

    const response = await removeLinkOverHttp(
      app,
      cookies,
      linkedTeapot,
      readOnlyLinkId(linkedTeapot)
    )

    expect(response.statusCode).toBe(200)
    const unlinkedKettle = await readIdea(kettle)
    expect(unlinkedKettle.links).toEqual([])
    await addLink(unlinkedKettle, 'conflicts-with', teapot)
  })

  it('refuses a removal from a version that is no longer current and keeps the Link', async () => {
    const kettle = await captureIdea()
    const linkedKettle = await addLink(kettle, 'builds-on', await captureIdea())

    const response = await removeLinkOverHttp(
      app,
      cookies,
      kettle,
      readOnlyLinkId(linkedKettle)
    )

    expect(response.statusCode).toBe(409)
    expect(await readIdea(kettle)).toEqual(linkedKettle)
  })

  it('refuses an unknown Link and a Link between other Ideas as not found', async () => {
    const kettle = await captureIdea()
    const linkedTeapot = await addLink(
      await captureIdea(),
      'builds-on',
      await captureIdea()
    )

    for (const linkId of ['no-such-link', readOnlyLinkId(linkedTeapot)]) {
      const response = await removeLinkOverHttp(app, cookies, kettle, linkId)

      expect(response.statusCode).toBe(404)
      expect(problemDetailsSchema.parse(response.json())).toMatchObject({
        title: 'Link not found'
      })
    }
    expect(await readIdea(linkedTeapot)).toEqual(linkedTeapot)
  })
})

describe('DELETE /api/ideas/:ideaId of a linked Idea', () => {
  it('removes its Links and records each removal on the Idea at the other end', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const teapot = await captureIdea()
    const cup = await captureIdea()
    const kettle = await addLink(
      await addLink(await captureIdea(), 'builds-on', teapot),
      'conflicts-with',
      cup
    )
    const linkedTeapot = await readIdea(teapot)
    const linkedCup = await readIdea(cup)

    const response = await deleteIdeaOverHttp(app, cookies, kettle)

    expect(response.statusCode).toBe(204)
    const keptTeapot = await readIdea(teapot)
    const keptCup = await readIdea(cup)
    expect(keptTeapot).toMatchObject({
      version: linkedTeapot.version + 1,
      links: []
    })
    expect(keptCup).toMatchObject({version: linkedCup.version + 1, links: []})
    expect(keptTeapot.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'link-removed',
        body: kettle.title,
        linkRelationship: 'built-on-by',
        accountId: me.id
      })
    )
    expect(keptCup.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'link-removed',
        body: kettle.title,
        linkRelationship: 'conflicts-with',
        accountId: me.id
      })
    )
  })
})
