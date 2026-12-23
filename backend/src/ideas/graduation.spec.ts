import {accountSchema} from '@alexandria/common/account-schema'
import {GRADUATION_LINK_MAX_LENGTH} from '@alexandria/common/graduation-link-max-length'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import {stageMoveRefusedSchema} from '@alexandria/common/stage-move-refused-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {addAssumptionOverHttp} from './testing/add-assumption-over-http.ts'
import {addQuestionOverHttp} from './testing/add-question-over-http.ts'
import {answerQuestionOverHttp} from './testing/answer-question-over-http.ts'
import {buildContribution} from './testing/build-contribution.ts'
import {captureIdeaOverHttp} from './testing/capture-idea-over-http.ts'
import {clearFirstStepOverHttp} from './testing/clear-first-step-over-http.ts'
import {captureReadyIdeaOverHttp} from './testing/capture-ready-idea-over-http.ts'
import {KETTLE_PROBLEM_TITLE} from '../problems/testing/kettle-problem-title.ts'
import {renameProblemOverHttp} from '../problems/testing/rename-problem-over-http.ts'
import {rewriteProblemOverHttp} from '../problems/testing/rewrite-problem-over-http.ts'
import {graduateIdeaOverHttp} from './testing/graduate-idea-over-http.ts'
import {KETTLE_ANSWER} from './testing/kettle-answer.ts'
import {KETTLE_ASSUMPTION} from './testing/kettle-assumption.ts'
import {KETTLE_QUESTION} from './testing/kettle-question.ts'
import {KETTLE_REFUTING_NOTE} from './testing/kettle-refuting-note.ts'
import {KETTLE_REPOSITORY_LINK} from './testing/kettle-repository-link.ts'
import {KETTLE_STATEMENT} from './testing/kettle-statement.ts'
import {KETTLE_TITLE} from './testing/kettle-title.ts'
import {mergeIdeasOverHttp} from './testing/merge-ideas-over-http.ts'
import {moveStageOverHttp} from './testing/move-stage-over-http.ts'
import {readIdeaOverHttp} from './testing/read-idea-over-http.ts'
import {renameIdeaOverHttp} from './testing/rename-idea-over-http.ts'
import {RENAMED_KETTLE_TITLE} from './testing/renamed-kettle-title.ts'
import {REWRITTEN_KETTLE_FIRST_STEP} from './testing/rewritten-kettle-first-step.ts'
import {REWRITTEN_KETTLE_STATEMENT} from './testing/rewritten-kettle-statement.ts'
import {reviveIdeaOverHttp} from './testing/revive-idea-over-http.ts'
import {rewriteCoreStatementOverHttp} from './testing/rewrite-core-statement-over-http.ts'
import {setFirstStepOverHttp} from './testing/set-first-step-over-http.ts'
import {setIdeaTypeOverHttp} from './testing/set-idea-type-over-http.ts'
import {shelveIdeaOverHttp} from './testing/shelve-idea-over-http.ts'
import {UNKNOWN_IDEA} from './testing/unknown-idea.ts'
import {REWORDED_KETTLE_ASSUMPTION} from './testing/reworded-kettle-assumption.ts'
import {SECOND_KETTLE_QUESTION} from './testing/second-kettle-question.ts'
import {setAssumptionStateOverHttp} from './testing/set-assumption-state-over-http.ts'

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

async function sendIdeaWrite(
  write: (idea: Idea) => Promise<LightMyRequestResponse>,
  idea: Idea
): Promise<Idea> {
  return ideaSchema.parse((await write(idea)).json())
}

async function graduate(idea: Idea): Promise<Idea> {
  return sendIdeaWrite(
    (current) =>
      graduateIdeaOverHttp(app, cookies, current, KETTLE_REPOSITORY_LINK),
    idea
  )
}

function captureReadyKettle(): Promise<Idea> {
  return captureReadyIdeaOverHttp(
    app,
    cookies,
    KETTLE_TITLE,
    KETTLE_PROBLEM_TITLE
  )
}

function getFirstProblem({problems}: Idea): Idea['problems'][number] {
  const [problem] = problems
  if (problem === undefined) throw new Error('The Ready Idea has no Problem')
  return problem
}

async function answerNewQuestion(
  idea: Idea,
  text: string,
  answer: string
): Promise<Idea> {
  const asked = await sendIdeaWrite(
    (current) => addQuestionOverHttp(app, cookies, current, {text}),
    idea
  )
  return sendIdeaWrite(
    (current) =>
      answerQuestionOverHttp(app, cookies, current, {
        questionId: asked.questions.at(-1)?.id ?? '',
        answer
      }),
    asked
  )
}

async function addTestedAssumption(
  idea: Idea,
  text: string,
  {state, note}: {state: 'confirmed' | 'refuted'; note: string}
): Promise<Idea> {
  const added = await sendIdeaWrite(
    (current) => addAssumptionOverHttp(app, cookies, current, text),
    idea
  )
  return sendIdeaWrite(
    (current) =>
      setAssumptionStateOverHttp(app, cookies, current, {
        assumptionId: current.assumptions.at(-1)?.id ?? '',
        state,
        note
      }),
    added
  )
}

async function captureFullyWorkedReadyIdea(): Promise<Idea> {
  let idea = await answerNewQuestion(
    await captureReadyKettle(),
    KETTLE_QUESTION,
    KETTLE_ANSWER
  )
  idea = await sendIdeaWrite(
    (current) =>
      addQuestionOverHttp(app, cookies, current, {
        text: SECOND_KETTLE_QUESTION
      }),
    idea
  )
  idea = await addTestedAssumption(idea, KETTLE_ASSUMPTION, {
    state: 'refuted',
    note: KETTLE_REFUTING_NOTE
  })
  return sendIdeaWrite(
    (current) =>
      addAssumptionOverHttp(app, cookies, current, REWORDED_KETTLE_ASSUMPTION),
    idea
  )
}

describe('the Hand-off Brief', () => {
  it('writes the Title, Problems, Questions and Assumptions as typed, each on its line', async () => {
    let ready = await captureReadyIdeaOverHttp(
      app,
      cookies,
      'Tea *for* two',
      KETTLE_PROBLEM_TITLE
    )
    const cold = getFirstProblem(ready)
    const rewritten = await rewriteProblemOverHttp(
      app,
      cookies,
      {id: cold.id, version: 1},
      'Tea goes cold\n\n- before anyone drinks it'
    )
    expect(rewritten.statusCode).toBe(200)
    ready = await answerNewQuestion(
      ready,
      '# Who\nshares a kettle?',
      KETTLE_ANSWER
    )
    ready = await sendIdeaWrite(
      (current) =>
        addAssumptionOverHttp(
          app,
          cookies,
          current,
          'People tell the kettle\r\nhow they take [tea]'
        ),
      ready
    )

    const graduated = await graduate(ready)

    expect(graduated.handOffBrief).toBe(`# Tea \\*for\\* two

## Core Statement

A kettle that remembers how each person takes tea

## Idea Type

Software

## Scale

Small

## Problems

- Cold tea: Tea goes cold \\- before anyone drinks it

## Answered Questions

### \\# Who shares a kettle\\?

Everyone in a shared flat

## Assumptions

- People tell the kettle how they take \\[tea\\] (Untested)

## First Step

Ask five tea drinkers how they take their tea

## Graduation Link

<https://github.com/example/tea-kettle>
`)
  })

  it('holds every section in order, with only the answered Questions', async () => {
    const ready = await captureFullyWorkedReadyIdea()

    const graduated = ideaSchema.parse(
      (
        await graduateIdeaOverHttp(app, cookies, ready, KETTLE_REPOSITORY_LINK)
      ).json()
    )

    expect(graduated.handOffBrief).toBe(`# Tea\\-minded kettle

## Core Statement

A kettle that remembers how each person takes tea

## Idea Type

Software

## Scale

Small

## Problems

- Cold tea: Tea goes cold before anyone drinks it

## Answered Questions

### Who shares a kettle\\?

Everyone in a shared flat

## Assumptions

- People tell the kettle how they take tea (Refuted)

  Nobody in the flat wanted to tell a kettle anything
- The kettle can learn how each person takes tea (Untested)

## First Step

Ask five tea drinkers how they take their tea

## Graduation Link

<https://github.com/example/tea-kettle>
`)
  })

  it('nests the headings of an answer below its Question, keeping their levels to each other', async () => {
    const ready = await answerNewQuestion(
      await captureReadyKettle(),
      KETTLE_QUESTION,
      '# Flats\n\nEveryone in a shared flat\n\n## Offices\n\nA team of four'
    )

    const graduated = await graduate(ready)

    expect(graduated.handOffBrief).toBe(`# Tea\\-minded kettle

## Core Statement

A kettle that remembers how each person takes tea

## Idea Type

Software

## Scale

Small

## Problems

- Cold tea: Tea goes cold before anyone drinks it

## Answered Questions

### Who shares a kettle\\?

#### Flats

Everyone in a shared flat

##### Offices

A team of four

## First Step

Ask five tea drinkers how they take their tea

## Graduation Link

<https://github.com/example/tea-kettle>
`)
  })

  it('nests underlined headings of an answer as # headings and leaves # lines in code alone', async () => {
    const ready = await answerNewQuestion(
      await captureReadyKettle(),
      KETTLE_QUESTION,
      '#2 shared\nflats\n======\n\nEveryone in a shared flat\n\nOffice #\n---\n\n> Big\n> offices\n> ---\n\n```sh\n# count the cups\n```'
    )

    const graduated = await graduate(ready)

    expect(graduated.handOffBrief).toBe(`# Tea\\-minded kettle

## Core Statement

A kettle that remembers how each person takes tea

## Idea Type

Software

## Scale

Small

## Problems

- Cold tea: Tea goes cold before anyone drinks it

## Answered Questions

### Who shares a kettle\\?

#### #2 shared flats

Everyone in a shared flat

##### Office \\#

> ##### Big offices

\`\`\`sh
# count the cups
\`\`\`

## First Step

Ask five tea drinkers how they take their tea

## Graduation Link

<https://github.com/example/tea-kettle>
`)
  })

  it('closes a code fence an answer leaves open, so the sections after it stay', async () => {
    const ready = await answerNewQuestion(
      await captureReadyKettle(),
      KETTLE_QUESTION,
      'Run this:\n\n~~~~sh\nboil --people 4'
    )

    const graduated = await graduate(ready)

    expect(graduated.handOffBrief).toBe(`# Tea\\-minded kettle

## Core Statement

A kettle that remembers how each person takes tea

## Idea Type

Software

## Scale

Small

## Problems

- Cold tea: Tea goes cold before anyone drinks it

## Answered Questions

### Who shares a kettle\\?

Run this:

~~~~sh
boil --people 4
~~~~

## First Step

Ask five tea drinkers how they take their tea

## Graduation Link

<https://github.com/example/tea-kettle>
`)
  })

  it('nests the headings of the Core Statement, First Step and a note below their section, no deeper than level 6', async () => {
    let ready = await captureReadyKettle()
    ready = await sendIdeaWrite(
      (current) =>
        rewriteCoreStatementOverHttp(
          app,
          cookies,
          current,
          '## Kettle\n\nA kettle that remembers how each person takes tea'
        ),
      ready
    )
    ready = await sendIdeaWrite(
      (current) =>
        setFirstStepOverHttp(
          app,
          cookies,
          current,
          '# Ask\n\nAsk five tea drinkers\n\n## Then\n\nBuild it'
        ),
      ready
    )
    ready = await addTestedAssumption(ready, KETTLE_ASSUMPTION, {
      state: 'confirmed',
      note: '# Flat\n\n## Room\n\n### Shelf\n\n#### Cup\n\n##### Drop'
    })

    const graduated = await graduate(ready)

    expect(graduated.handOffBrief).toBe(`# Tea\\-minded kettle

## Core Statement

### Kettle

A kettle that remembers how each person takes tea

## Idea Type

Software

## Scale

Small

## Problems

- Cold tea: Tea goes cold before anyone drinks it

## Assumptions

- People tell the kettle how they take tea (Confirmed)

  ### Flat

  #### Room

  ##### Shelf

  ###### Cup

  ###### Drop

## First Step

### Ask

Ask five tea drinkers

#### Then

Build it

## Graduation Link

<https://github.com/example/tea-kettle>
`)
  })

  it("keeps an Assumption's note, with its paragraphs and lists, under the Assumption", async () => {
    let ready = await captureReadyKettle()
    ready = await addTestedAssumption(ready, KETTLE_ASSUMPTION, {
      state: 'confirmed',
      note: 'Four of five said yes.\n\nThey wanted:\n- milk first\n- no sugar'
    })
    ready = await sendIdeaWrite(
      (current) =>
        addAssumptionOverHttp(
          app,
          cookies,
          current,
          REWORDED_KETTLE_ASSUMPTION
        ),
      ready
    )

    const graduated = await graduate(ready)

    expect(graduated.handOffBrief).toBe(`# Tea\\-minded kettle

## Core Statement

A kettle that remembers how each person takes tea

## Idea Type

Software

## Scale

Small

## Problems

- Cold tea: Tea goes cold before anyone drinks it

## Assumptions

- People tell the kettle how they take tea (Confirmed)

  Four of five said yes.

  They wanted:
  - milk first
  - no sugar
- The kettle can learn how each person takes tea (Untested)

## First Step

Ask five tea drinkers how they take their tea

## Graduation Link

<https://github.com/example/tea-kettle>
`)
  })

  it('leaves out the sections the Idea has nothing for', async () => {
    const ready = await captureReadyKettle()

    const graduated = await graduate(ready)

    expect(graduated.handOffBrief).toBe(`# Tea\\-minded kettle

## Core Statement

A kettle that remembers how each person takes tea

## Idea Type

Software

## Scale

Small

## Problems

- Cold tea: Tea goes cold before anyone drinks it

## First Step

Ask five tea drinkers how they take their tea

## Graduation Link

<https://github.com/example/tea-kettle>
`)
  })

  it('is the same for two Ideas built the same way', async () => {
    const first = await graduate(await captureFullyWorkedReadyIdea())
    await renameIdeaOverHttp(app, cookies, first, RENAMED_KETTLE_TITLE)
    const cold = getFirstProblem(first)
    await renameProblemOverHttp(
      app,
      cookies,
      {id: cold.id, version: 1},
      'Renamed cold tea'
    )

    const second = await graduate(await captureFullyWorkedReadyIdea())

    expect(second.handOffBrief).toBe(first.handOffBrief)
  })

  it('stays as it was at Graduation after the Idea is edited', async () => {
    const graduated = await graduate(await captureFullyWorkedReadyIdea())

    let edited = await sendIdeaWrite(
      (current) =>
        renameIdeaOverHttp(app, cookies, current, RENAMED_KETTLE_TITLE),
      graduated
    )
    edited = await sendIdeaWrite(
      (current) =>
        rewriteCoreStatementOverHttp(
          app,
          cookies,
          current,
          REWRITTEN_KETTLE_STATEMENT
        ),
      edited
    )
    edited = await sendIdeaWrite(
      (current) =>
        setFirstStepOverHttp(
          app,
          cookies,
          current,
          REWRITTEN_KETTLE_FIRST_STEP
        ),
      edited
    )
    edited = await sendIdeaWrite(
      (current) =>
        addQuestionOverHttp(app, cookies, current, {
          text: SECOND_KETTLE_QUESTION
        }),
      edited
    )

    expect(edited).toMatchObject({
      title: RENAMED_KETTLE_TITLE,
      coreStatement: REWRITTEN_KETTLE_STATEMENT,
      firstStep: REWRITTEN_KETTLE_FIRST_STEP,
      stage: 'graduated',
      handOffBrief: graduated.handOffBrief
    })
  })
})

describe('the Hand-off Brief before Graduation', () => {
  it('is the one kept at Graduation, without the Graduation link', async () => {
    const ready = await captureFullyWorkedReadyIdea()

    const read = await readIdeaOverHttp(app, cookies, ready.id)
    const graduated = await graduate(ready)

    expect(read.handOffBrief).toContain(`# Tea\\-minded kettle

## Core Statement

A kettle that remembers how each person takes tea
`)
    expect(read.handOffBrief).not.toContain('Graduation Link')
    expect(graduated.handOffBrief).toBe(
      `${String(read.handOffBrief)}
## Graduation Link

<https://github.com/example/tea-kettle>
`
    )
  })

  it('follows a change to the Idea', async () => {
    const ready = await captureReadyKettle()

    const rewritten = await sendIdeaWrite(
      (current) =>
        rewriteCoreStatementOverHttp(
          app,
          cookies,
          current,
          REWRITTEN_KETTLE_STATEMENT
        ),
      ready
    )

    expect(rewritten.handOffBrief).toContain(
      `## Core Statement\n\n${REWRITTEN_KETTLE_STATEMENT}\n`
    )
  })

  it('follows a linked Problem that is renamed and rewritten', async () => {
    const ready = await captureReadyKettle()
    const cold = getFirstProblem(ready)
    await renameProblemOverHttp(
      app,
      cookies,
      {id: cold.id, version: 1},
      'Lukewarm tea'
    )
    const rewritten = await rewriteProblemOverHttp(
      app,
      cookies,
      {id: cold.id, version: 2},
      'Nobody drinks it in time'
    )
    expect(rewritten.statusCode).toBe(200)

    const read = await readIdeaOverHttp(app, cookies, ready.id)

    expect(read.handOffBrief).toContain(
      '## Problems\n\n- Lukewarm tea: Nobody drinks it in time\n'
    )
  })

  it('leaves out the First Step of a Ready Idea that lost it', async () => {
    const ready = await captureReadyKettle()

    const cleared = await sendIdeaWrite(
      (current) => clearFirstStepOverHttp(app, cookies, current),
      ready
    )

    expect(cleared.stage).toBe('ready')
    expect(cleared.handOffBrief).toBe(`# Tea\\-minded kettle

## Core Statement

A kettle that remembers how each person takes tea

## Idea Type

Software

## Scale

Small

## Problems

- Cold tea: Tea goes cold before anyone drinks it
`)
  })

  it('is gone once the Idea moves back, and there again once it is Ready', async () => {
    const ready = await captureReadyKettle()

    const shaped = await sendIdeaWrite(
      (current) => moveStageOverHttp(app, cookies, current, 'shaped'),
      ready
    )
    const readyAgain = await sendIdeaWrite(
      (current) => moveStageOverHttp(app, cookies, current, 'ready'),
      shaped
    )

    expect(shaped.handOffBrief).toBeNull()
    expect(readyAgain.handOffBrief).toBe(ready.handOffBrief)
    expect(readyAgain.handOffBrief).not.toBeNull()
  })

  it('is gone while the Idea is Shelved', async () => {
    const ready = await captureReadyKettle()

    const shelved = await sendIdeaWrite(
      (current) => shelveIdeaOverHttp(app, cookies, current),
      ready
    )
    const revived = await sendIdeaWrite(
      (current) => reviveIdeaOverHttp(app, cookies, current),
      shelved
    )

    expect(shelved.handOffBrief).toBeNull()
    expect(revived.handOffBrief).toBe(ready.handOffBrief)
    expect(revived.handOffBrief).not.toBeNull()
  })

  it('is gone once the Idea is retyped to Other', async () => {
    const ready = await captureReadyKettle()

    const other = await sendIdeaWrite(
      (current) => setIdeaTypeOverHttp(app, cookies, current, 'other'),
      ready
    )

    expect(other.stage).toBeNull()
    expect(other.handOffBrief).toBeNull()
  })

  it('is gone once the Ready Idea is merged into another', async () => {
    const ready = await captureReadyKettle()
    const spark = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const merged = await mergeIdeasOverHttp(app, cookies, [ready, spark])
    expect(merged.statusCode).toBe(201)

    const original = await readIdeaOverHttp(app, cookies, ready.id)

    expect(original.stage).toBe('ready')
    expect(original.handOffBrief).toBeNull()
  })
})

describe('a Graduated Idea', () => {
  it.each([
    [
      'a stage move',
      (idea: Idea) => moveStageOverHttp(app, cookies, idea, 'ready')
    ],
    ['Shelving', (idea: Idea) => shelveIdeaOverHttp(app, cookies, idea)],
    [
      'retyping',
      (idea: Idea) => setIdeaTypeOverHttp(app, cookies, idea, 'business')
    ],
    [
      'retyping to Other',
      (idea: Idea) => setIdeaTypeOverHttp(app, cookies, idea, 'other')
    ],
    [
      'a second Graduation',
      (idea: Idea) =>
        graduateIdeaOverHttp(app, cookies, idea, 'https://example.com/other')
    ]
  ])('refuses %s and changes nothing', async (_, change) => {
    const graduated = await graduate(
      await captureReadyIdeaOverHttp(app, cookies)
    )

    const response = await change(graduated)

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Idea graduated'
    })
    expect(await readIdeaOverHttp(app, cookies, graduated.id)).toEqual(
      graduated
    )
  })

  it('stays Graduated with nothing missing when it loses its First Step', async () => {
    const graduated = await graduate(
      await captureReadyIdeaOverHttp(app, cookies)
    )

    const response = await clearFirstStepOverHttp(app, cookies, graduated)

    expect(ideaSchema.parse(response.json())).toMatchObject({
      stage: 'graduated',
      firstStep: null,
      missingRequirements: []
    })
  })
})

describe('POST /api/ideas/:ideaId/graduate', () => {
  it('graduates a Ready Idea with its link and records it for the Account', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const ready = await captureReadyIdeaOverHttp(app, cookies)

    const response = await graduateIdeaOverHttp(
      app,
      cookies,
      ready,
      KETTLE_REPOSITORY_LINK
    )

    expect(response.statusCode).toBe(200)
    const graduated = ideaSchema.parse(response.json())
    expect(graduated).toMatchObject({
      stage: 'graduated',
      graduationLink: KETTLE_REPOSITORY_LINK,
      missingRequirements: [],
      version: ready.version + 1
    })
    expect(graduated.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'graduated',
        body: KETTLE_REPOSITORY_LINK,
        accountId: me.id
      })
    )
  })

  it.each([
    ['without a link', undefined],
    ['with an empty link', ''],
    ['with text that is not a link', 'the kettle repository'],
    ['with an ftp link', 'ftp://example.com/tea-kettle'],
    ['with a mailto link', 'mailto:tea@example.com'],
    ['with a javascript link', 'javascript:alert(1)']
  ])('refuses Graduation %s and changes nothing', async (_, link) => {
    const ready = await captureReadyIdeaOverHttp(app, cookies)

    const response = await graduateIdeaOverHttp(app, cookies, ready, link)

    expect(response.statusCode).toBe(400)
    expect(await readIdeaOverHttp(app, cookies, ready.id)).toEqual(ready)
  })

  it(`refuses a link longer than ${String(GRADUATION_LINK_MAX_LENGTH)} characters and accepts one of exactly that length`, async () => {
    const ready = await captureReadyIdeaOverHttp(app, cookies)
    const linkOfLength = (length: number) =>
      KETTLE_REPOSITORY_LINK.padEnd(length, 'x')

    const tooLong = await graduateIdeaOverHttp(
      app,
      cookies,
      ready,
      linkOfLength(GRADUATION_LINK_MAX_LENGTH + 1)
    )
    const longest = await graduateIdeaOverHttp(
      app,
      cookies,
      ready,
      linkOfLength(GRADUATION_LINK_MAX_LENGTH)
    )

    expect(tooLong.statusCode).toBe(400)
    expect(longest.statusCode).toBe(200)
  })

  it('accepts a plain http link', async () => {
    const ready = await captureReadyIdeaOverHttp(app, cookies)

    const response = await graduateIdeaOverHttp(
      app,
      cookies,
      ready,
      'http://tea.example.com/kettle'
    )

    expect(response.statusCode).toBe(200)
  })

  it('refuses a Spark, which has to pass every stage first', async () => {
    const spark = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    const response = await graduateIdeaOverHttp(
      app,
      cookies,
      spark,
      KETTLE_REPOSITORY_LINK
    )

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Stage skipped'
    })
    expect(await readIdeaOverHttp(app, cookies, spark.id)).toEqual(spark)
  })

  it('refuses a Ready Idea that lost its First Step and lists it', async () => {
    const ready = await captureReadyIdeaOverHttp(app, cookies)
    const cleared = ideaSchema.parse(
      (await clearFirstStepOverHttp(app, cookies, ready)).json()
    )

    const response = await graduateIdeaOverHttp(
      app,
      cookies,
      cleared,
      KETTLE_REPOSITORY_LINK
    )

    expect(response.statusCode).toBe(409)
    expect(stageMoveRefusedSchema.parse(response.json())).toMatchObject({
      missingRequirements: ['first-step']
    })
  })

  it('refuses a Shelved Idea', async () => {
    const ready = await captureReadyIdeaOverHttp(app, cookies)
    const shelved = ideaSchema.parse(
      (await shelveIdeaOverHttp(app, cookies, ready)).json()
    )

    const response = await graduateIdeaOverHttp(
      app,
      cookies,
      shelved,
      KETTLE_REPOSITORY_LINK
    )

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Idea shelved'
    })
  })

  it('refuses an Other Idea', async () => {
    const other = await captureIdeaOverHttp(
      app,
      cookies,
      'A stray thought about rain',
      undefined,
      'other'
    )

    const response = await graduateIdeaOverHttp(
      app,
      cookies,
      other,
      KETTLE_REPOSITORY_LINK
    )

    expect(response.statusCode).toBe(409)
    expect(problemDetailsSchema.parse(response.json())).toMatchObject({
      title: 'Idea outside the Lifecycle'
    })
  })

  it('refuses Graduation from a version that is no longer current', async () => {
    const ready = await captureReadyIdeaOverHttp(app, cookies)

    const response = await graduateIdeaOverHttp(
      app,
      cookies,
      {id: ready.id, version: ready.version - 1},
      KETTLE_REPOSITORY_LINK
    )

    expect(response.statusCode).toBe(409)
    expect(await readIdeaOverHttp(app, cookies, ready.id)).toEqual(ready)
  })

  it('refuses an unknown Idea as not found', async () => {
    const response = await graduateIdeaOverHttp(
      app,
      cookies,
      UNKNOWN_IDEA,
      KETTLE_REPOSITORY_LINK
    )

    expect(response.statusCode).toBe(404)
  })
})

describe('PUT /api/ideas/:ideaId/stage', () => {
  it('refuses a move to Graduated, which needs a link', async () => {
    const ready = await captureReadyIdeaOverHttp(app, cookies)

    const response = await moveStageOverHttp(app, cookies, ready, 'graduated')

    expect(response.statusCode).toBe(400)
    expect(await readIdeaOverHttp(app, cookies, ready.id)).toEqual(ready)
  })
})
