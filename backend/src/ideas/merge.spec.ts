import {accountSchema} from '@alexandria/common/account-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {ideaTitleTakenSchema} from '@alexandria/common/idea-title-taken-schema'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {createProblemOverHttp} from '../problems/testing/create-problem-over-http.ts'
import {deleteProblemOverHttp} from '../problems/testing/delete-problem-over-http.ts'
import {KETTLE_PROBLEM} from '../problems/testing/kettle-problem.ts'
import {SECOND_PROBLEM} from '../problems/testing/second-problem.ts'
import {addAssumptionOverHttp} from './testing/add-assumption-over-http.ts'
import {addLinkOverHttp} from './testing/add-link-over-http.ts'
import {addQuestionOverHttp} from './testing/add-question-over-http.ts'
import {advanceIdeaOverHttp} from './testing/advance-idea-over-http.ts'
import {answerQuestionOverHttp} from './testing/answer-question-over-http.ts'
import {buildContribution} from './testing/build-contribution.ts'
import {captureIdeaOverHttp} from './testing/capture-idea-over-http.ts'
import {captureReadyIdeaOverHttp} from './testing/capture-ready-idea-over-http.ts'
import {deleteIdeaOverHttp} from './testing/delete-idea-over-http.ts'
import {graduateIdeaOverHttp} from './testing/graduate-idea-over-http.ts'
import {KETTLE_ANSWER} from './testing/kettle-answer.ts'
import {KETTLE_ASSUMPTION} from './testing/kettle-assumption.ts'
import {KETTLE_FIRST_STEP} from './testing/kettle-first-step.ts'
import {KETTLE_NOTE} from './testing/kettle-note.ts'
import {KETTLE_QUESTION} from './testing/kettle-question.ts'
import {KETTLE_REFUTING_NOTE} from './testing/kettle-refuting-note.ts'
import {KETTLE_REPOSITORY_LINK} from './testing/kettle-repository-link.ts'
import {KETTLE_STATEMENT} from './testing/kettle-statement.ts'
import {linkProblemOverHttp} from './testing/link-problem-over-http.ts'
import {mergeIdeasOverHttp} from './testing/merge-ideas-over-http.ts'
import {readIdeaOverHttp} from './testing/read-idea-over-http.ts'
import {removeLinkOverHttp} from './testing/remove-link-over-http.ts'
import {renameIdeaOverHttp} from './testing/rename-idea-over-http.ts'
import {REWORDED_KETTLE_ASSUMPTION} from './testing/reworded-kettle-assumption.ts'
import {REWRITTEN_KETTLE_STATEMENT} from './testing/rewritten-kettle-statement.ts'
import {SECOND_KETTLE_QUESTION} from './testing/second-kettle-question.ts'
import {setAssumptionStateOverHttp} from './testing/set-assumption-state-over-http.ts'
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

function captureIdea(ideaType?: IdeaType): Promise<Idea> {
  return captureIdeaOverHttp(
    app,
    cookies,
    KETTLE_STATEMENT,
    uniqueTitle(),
    ideaType
  )
}

function readIdea({id}: Pick<Idea, 'id'>): Promise<Idea> {
  return readIdeaOverHttp(app, cookies, id)
}

async function listIdeas(): Promise<Idea[]> {
  const response = await app.inject({
    method: 'GET',
    url: '/api/ideas',
    cookies
  })
  return ideaSchema.array().parse(response.json())
}

async function expectSaved(
  sending: Promise<LightMyRequestResponse>
): Promise<Idea> {
  const response = await sending
  expect(response.statusCode).toBeLessThan(300)
  return ideaSchema.parse(response.json())
}

function merge(
  originals: Pick<Idea, 'id' | 'version'>[],
  newIdea: {title?: string; coreStatement?: string; ideaType?: string} = {}
): Promise<LightMyRequestResponse> {
  return mergeIdeasOverHttp(app, cookies, originals, newIdea)
}

function ask(
  idea: Idea,
  question: {text: string; blocking?: boolean}
): Promise<Idea> {
  return expectSaved(addQuestionOverHttp(app, cookies, idea, question))
}

async function assumeRefuted(idea: Idea, text: string): Promise<Idea> {
  const assuming = await expectSaved(
    addAssumptionOverHttp(app, cookies, idea, text)
  )
  return expectSaved(
    setAssumptionStateOverHttp(app, cookies, assuming, {
      assumptionId: String(assuming.assumptions[0]?.id),
      state: 'refuted',
      note: KETTLE_REFUTING_NOTE
    })
  )
}

async function expectRefusedMerge(
  originals: Pick<Idea, 'id' | 'version'>[],
  status: number,
  title: string,
  newIdea: {title?: string; ideaType?: string} = {}
): Promise<void> {
  const before = await listIdeas()

  const response = await merge(originals, newIdea)

  expect(response.statusCode).toBe(status)
  expect(problemDetailsSchema.parse(response.json())).toMatchObject({title})
  expect(await listIdeas()).toEqual(before)
}

function expectMergedRefusal(response: LightMyRequestResponse): void {
  expect(response.statusCode).toBe(409)
  expect(problemDetailsSchema.parse(response.json())).toMatchObject({
    title: 'Idea merged'
  })
}

describe('POST /api/merges', () => {
  it('creates a Spark linked to every original, and freezes the originals at their stages', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const spark = await captureIdea()
    const ready = await captureReadyIdeaOverHttp(app, cookies)
    const title = uniqueTitle()

    const response = await merge([spark, ready], {
      title,
      coreStatement: REWRITTEN_KETTLE_STATEMENT,
      ideaType: 'business'
    })

    expect(response.statusCode).toBe(201)
    const merged = ideaSchema.parse(response.json())
    expect(merged).toMatchObject({
      title,
      coreStatement: REWRITTEN_KETTLE_STATEMENT,
      ideaType: 'business',
      stage: 'spark',
      mergedIntoTitle: null,
      version: 1
    })
    expect(
      merged.links.map(({relationship, linkedIdea}) => ({
        relationship,
        linkedIdea
      }))
    ).toEqual([
      {
        relationship: 'merged-from',
        linkedIdea: {id: spark.id, title: spark.title}
      },
      {
        relationship: 'merged-from',
        linkedIdea: {id: ready.id, title: ready.title}
      }
    ])
    expect(merged.contributions.slice(0, 3)).toEqual([
      buildContribution({
        kind: 'captured',
        body: REWRITTEN_KETTLE_STATEMENT,
        accountId: me.id
      }),
      ...[spark, ready].map((original) =>
        buildContribution({
          kind: 'merged',
          body: original.title,
          linkRelationship: 'merged-from',
          accountId: me.id
        })
      )
    ])
    for (const original of [spark, ready]) {
      expect(await readIdea(original)).toEqual({
        ...original,
        mergedIntoTitle: title,
        missingRequirements: [],
        version: original.version + 1,
        links: [
          {
            id: expect.any(String) as string,
            relationship: 'merged-into',
            linkedIdea: {id: merged.id, title}
          }
        ],
        contributions: [
          ...original.contributions,
          buildContribution({
            kind: 'merged',
            body: title,
            linkRelationship: 'merged-into',
            accountId: me.id
          })
        ]
      })
    }
  })

  it('inherits each Problem once, the unanswered Questions and the Assumptions with their states, as copies', async () => {
    const shared = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    const own = await createProblemOverHttp(app, cookies, SECOND_PROBLEM)
    let kettle = await captureIdea()
    kettle = await expectSaved(
      linkProblemOverHttp(app, cookies, kettle, shared.id)
    )
    kettle = await ask(kettle, {text: KETTLE_QUESTION, blocking: true})
    kettle = await assumeRefuted(kettle, KETTLE_ASSUMPTION)
    let teapot = await captureIdea()
    for (const problem of [shared, own]) {
      teapot = await expectSaved(
        linkProblemOverHttp(app, cookies, teapot, problem.id)
      )
    }
    teapot = await ask(teapot, {text: 'Is this one answered?'})
    teapot = await expectSaved(
      answerQuestionOverHttp(app, cookies, teapot, {
        questionId: String(teapot.questions[0]?.id),
        answer: KETTLE_ANSWER
      })
    )
    teapot = await ask(teapot, {text: SECOND_KETTLE_QUESTION})
    teapot = await expectSaved(
      addAssumptionOverHttp(app, cookies, teapot, REWORDED_KETTLE_ASSUMPTION)
    )

    const merged = await expectSaved(merge([kettle, teapot]))

    expect(merged.problems.map(({id}) => id).sort()).toEqual(
      [shared.id, own.id].sort()
    )
    const id = expect.any(String) as string
    expect(merged.questions).toEqual([
      {id, text: KETTLE_QUESTION, blocking: true, answer: null},
      {id, text: SECOND_KETTLE_QUESTION, blocking: false, answer: null}
    ])
    expect(merged.assumptions).toEqual([
      {
        id,
        text: KETTLE_ASSUMPTION,
        state: 'refuted',
        note: KETTLE_REFUTING_NOTE
      },
      {id, text: REWORDED_KETTLE_ASSUMPTION, state: 'untested', note: null}
    ])

    await expectSaved(
      answerQuestionOverHttp(app, cookies, merged, {
        questionId: String(merged.questions[0]?.id),
        answer: KETTLE_ANSWER
      })
    )
    expect((await readIdea(kettle)).questions).toEqual(kettle.questions)
  })

  it('inherits no Links, Scale or First Step', async () => {
    const ready = await captureReadyIdeaOverHttp(app, cookies)
    const linked = await expectSaved(
      addLinkOverHttp(app, cookies, ready, {
        type: 'builds-on',
        linkedIdeaId: (await captureIdea()).id
      })
    )

    const merged = await expectSaved(merge([linked, await captureIdea()]))

    expect(merged).toMatchObject({scale: null, firstStep: null})
    expect(merged.links.map(({relationship}) => relationship)).toEqual([
      'merged-from',
      'merged-from'
    ])
  })

  it('merges a Shelved Idea, which stays Shelved', async () => {
    const shelved = await expectSaved(
      shelveIdeaOverHttp(app, cookies, await captureIdea())
    )

    await expectSaved(merge([shelved, await captureIdea()]))

    expect(await readIdea(shelved)).toMatchObject({
      stage: 'shelved',
      shelvedFrom: 'spark'
    })
  })

  it('merges a new Idea again, with the Ideas it came from still frozen', async () => {
    const first = await captureIdea()
    const merged = await expectSaved(merge([first, await captureIdea()]))

    const mergedAgain = await expectSaved(merge([merged, await captureIdea()]))

    expect(await readIdea(merged)).toMatchObject({
      mergedIntoTitle: mergedAgain.title
    })
    expect(await readIdea(first)).toMatchObject({
      mergedIntoTitle: merged.title
    })
  })

  it('refuses an Idea of type Other', async () => {
    await expectRefusedMerge(
      [await captureIdea(), await captureIdea('other')],
      409,
      'Idea not mergeable'
    )
  })

  it('refuses a Graduated Idea', async () => {
    const graduated = await expectSaved(
      graduateIdeaOverHttp(
        app,
        cookies,
        await captureReadyIdeaOverHttp(app, cookies),
        KETTLE_REPOSITORY_LINK
      )
    )

    await expectRefusedMerge(
      [await captureIdea(), graduated],
      409,
      'Idea not mergeable'
    )
  })

  it('refuses an Idea that was merged already', async () => {
    const original = await captureIdea()
    await merge([original, await captureIdea()])

    await expectRefusedMerge(
      [await captureIdea(), await readIdea(original)],
      409,
      'Idea merged'
    )
  })

  it('refuses the whole Merge when one version is no longer current', async () => {
    const stale = await captureIdea()
    await renameIdeaOverHttp(app, cookies, stale, uniqueTitle())

    await expectRefusedMerge(
      [await captureIdea(), stale],
      409,
      'Version conflict'
    )
  })

  it('refuses an unknown Idea', async () => {
    await expectRefusedMerge(
      [await captureIdea(), UNKNOWN_IDEA],
      404,
      'Idea not found'
    )
  })

  it('refuses the Title of an original, naming it as the holder', async () => {
    const original = await captureIdea()
    const other = await captureIdea()

    const response = await merge([original, other], {
      title: original.title.toUpperCase()
    })

    expect(response.statusCode).toBe(409)
    expect(ideaTitleTakenSchema.parse(response.json()).ideaId).toBe(original.id)
    expect(await listIdeas()).toEqual([original, other])
  })

  it('refuses fewer than two Ideas, the same Idea twice and the Idea Type Other', async () => {
    const kettle = await captureIdea()
    const teapot = await captureIdea()

    await expectRefusedMerge([kettle], 400, 'Bad Request')
    await expectRefusedMerge([kettle, kettle], 400, 'Bad Request')
    await expectRefusedMerge([kettle, teapot], 400, 'Bad Request', {
      ideaType: 'other'
    })
  })
})

describe('a merged original', () => {
  it('refuses every write over HTTP and stays as it was', async () => {
    let kettle = await advanceIdeaOverHttp(
      app,
      cookies,
      await captureIdea(),
      'explored'
    )
    kettle = await ask(kettle, {text: KETTLE_QUESTION})
    kettle = await assumeRefuted(kettle, KETTLE_ASSUMPTION)
    const teapot = await captureIdea()
    await merge([kettle, await captureIdea()])
    const original = await readIdea(kettle)
    const {version} = original
    const problem = `problems/${String(original.problems[0]?.id)}`
    const question = `questions/${String(original.questions[0]?.id)}`
    const assumption = `assumptions/${String(original.assumptions[0]?.id)}`
    const writes: ['PUT' | 'POST' | 'DELETE', string, object?][] = [
      ['PUT', 'title', {title: uniqueTitle()}],
      ['PUT', 'core-statement', {coreStatement: REWRITTEN_KETTLE_STATEMENT}],
      ['PUT', problem, {}],
      ['DELETE', problem],
      ['PUT', 'stage', {stage: 'spark'}],
      ['POST', 'graduate', {link: KETTLE_REPOSITORY_LINK}],
      ['POST', 'shelve', {}],
      ['POST', 'revive', {}],
      ['PUT', 'type', {ideaType: 'other'}],
      ['PUT', 'scale', {scale: 'large'}],
      ['PUT', 'first-step', {firstStep: KETTLE_FIRST_STEP}],
      ['DELETE', 'first-step'],
      ['POST', 'questions', {text: SECOND_KETTLE_QUESTION}],
      ['PUT', `${question}/answer`, {answer: KETTLE_ANSWER}],
      ['DELETE', `${question}/answer`],
      ['PUT', `${question}/blocking`, {blocking: true}],
      ['PUT', `${question}/text`, {text: SECOND_KETTLE_QUESTION}],
      ['POST', 'notes', {text: KETTLE_NOTE}],
      ['POST', 'assumptions', {text: REWORDED_KETTLE_ASSUMPTION}],
      ['PUT', `${assumption}/text`, {text: REWORDED_KETTLE_ASSUMPTION}],
      ['PUT', `${assumption}/state`, {state: 'confirmed'}],
      ['POST', 'links', {type: 'builds-on', linkedIdeaId: teapot.id}],
      ['DELETE', `links/${String(original.links[0]?.id)}`]
    ]

    for (const [method, path, body] of writes) {
      const url = `/api/ideas/${original.id}/${path}`
      const response = await app.inject(
        body === undefined
          ? {method, url, cookies, query: {version: String(version)}}
          : {method, url, cookies, payload: {...body, version}}
      )

      expect(
        {method, path, ...problemDetailsSchema.parse(response.json())},
        `${method} ${path}`
      ).toMatchObject({method, path, status: 409, title: 'Idea merged'})
    }
    expect(await readIdea(original)).toEqual(original)
  })

  it('keeps its other Links, which can not be added to or removed from the other side', async () => {
    const teapot = await captureIdea()
    const kettle = await expectSaved(
      addLinkOverHttp(app, cookies, await captureIdea(), {
        type: 'builds-on',
        linkedIdeaId: teapot.id
      })
    )
    const merged = await expectSaved(merge([kettle, await captureIdea()]))
    const linkedTeapot = await readIdea(teapot)

    const responses = [
      await addLinkOverHttp(app, cookies, linkedTeapot, {
        type: 'conflicts-with',
        linkedIdeaId: kettle.id
      }),
      await removeLinkOverHttp(
        app,
        cookies,
        linkedTeapot,
        String(linkedTeapot.links[0]?.id)
      ),
      await removeLinkOverHttp(
        app,
        cookies,
        merged,
        String(merged.links[0]?.id)
      )
    ]

    responses.forEach(expectMergedRefusal)
    expect(await readIdea(teapot)).toEqual(linkedTeapot)
    expect(await readIdea(merged)).toEqual(merged)
    expect(
      (await readIdea(kettle)).links.map(({relationship}) => relationship)
    ).toEqual(['builds-on', 'merged-into'])
  })

  it('keeps its Problem from being deleted until it is deleted itself', async () => {
    const problem = await createProblemOverHttp(app, cookies, KETTLE_PROBLEM)
    const kettle = await expectSaved(
      linkProblemOverHttp(app, cookies, await captureIdea(), problem.id)
    )
    const merged = await expectSaved(merge([kettle, await captureIdea()]))
    await deleteIdeaOverHttp(app, cookies, merged)

    const refusal = await deleteProblemOverHttp(app, cookies, problem.id)
    expect(refusal.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(refusal.json()).detail).toContain(
      'delete those that were merged'
    )

    await deleteIdeaOverHttp(app, cookies, await readIdea(kettle))
    const deletion = await deleteProblemOverHttp(app, cookies, problem.id)
    expect(deletion.statusCode).toBe(204)
  })

  it('follows the Title of the new Idea', async () => {
    const kettle = await captureIdea()
    const bystander = await captureIdea()
    const merged = await expectSaved(merge([kettle, await captureIdea()]))
    const title = uniqueTitle()

    await renameIdeaOverHttp(app, cookies, merged, title)

    expect(await readIdea(kettle)).toMatchObject({mergedIntoTitle: title})
    expect(await readIdea(bystander)).toEqual(bystander)
  })

  it('stays frozen, under the Title of the new Idea, after that Idea is deleted', async () => {
    const kettle = await captureIdea()
    const merged = await expectSaved(merge([kettle, await captureIdea()]))
    const original = await readIdea(kettle)

    const deletion = await deleteIdeaOverHttp(app, cookies, merged)

    expect(deletion.statusCode).toBe(204)
    expect(await readIdea(kettle)).toEqual({...original, links: []})
    expectMergedRefusal(
      await renameIdeaOverHttp(app, cookies, original, uniqueTitle())
    )
  })

  it('records nothing when an Idea it was linked to is deleted', async () => {
    const teapot = await captureIdea()
    const kettle = await expectSaved(
      addLinkOverHttp(app, cookies, await captureIdea(), {
        type: 'builds-on',
        linkedIdeaId: teapot.id
      })
    )
    await merge([kettle, await captureIdea()])
    const original = await readIdea(kettle)

    await deleteIdeaOverHttp(app, cookies, await readIdea(teapot))

    expect(await readIdea(kettle)).toEqual({
      ...original,
      links: original.links.filter(
        ({relationship}) => relationship === 'merged-into'
      )
    })
  })

  it('can be deleted, and the new Idea keeps what it inherited', async () => {
    let kettle = await advanceIdeaOverHttp(
      app,
      cookies,
      await captureIdea(),
      'explored'
    )
    kettle = await ask(kettle, {text: KETTLE_QUESTION, blocking: true})
    kettle = await assumeRefuted(kettle, KETTLE_ASSUMPTION)
    const merged = await expectSaved(merge([kettle, await captureIdea()]))

    const deletion = await deleteIdeaOverHttp(
      app,
      cookies,
      await readIdea(kettle)
    )

    expect(deletion.statusCode).toBe(204)
    const kept = await readIdea(merged)
    expect(kept.problems).toEqual(merged.problems)
    expect(kept.problems).toHaveLength(1)
    expect(kept.questions).toEqual(merged.questions)
    expect(kept.questions).toHaveLength(1)
    expect(kept.assumptions).toEqual(merged.assumptions)
    expect(kept.assumptions).toHaveLength(1)
    expect(kept.contributions.at(-1)).toMatchObject({
      kind: 'link-removed',
      body: kettle.title,
      linkRelationship: 'merged-from'
    })
  })

  it('records nothing on the new Idea when deleted after that Idea was merged itself', async () => {
    const kettle = await captureIdea()
    const merged = await expectSaved(merge([kettle, await captureIdea()]))
    await merge([merged, await captureIdea()])
    const frozen = await readIdea(merged)

    const deletion = await deleteIdeaOverHttp(
      app,
      cookies,
      await readIdea(kettle)
    )

    expect(deletion.statusCode).toBe(204)
    expect(await readIdea(merged)).toEqual({
      ...frozen,
      links: frozen.links.filter(({linkedIdea}) => linkedIdea.id !== kettle.id)
    })
  })
})
