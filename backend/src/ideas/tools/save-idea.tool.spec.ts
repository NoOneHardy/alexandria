import {ideaSchema} from '@alexandria/common/idea-schema'
import {problemSchema} from '@alexandria/common/problem-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {KETTLE_ASSUMPTION} from '../testing/kettle-assumption.ts'
import {KETTLE_TITLE} from '../testing/kettle-title.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {KETTLE_PROBLEM} from '../../problems/testing/kettle-problem.ts'
import {KETTLE_QUESTION} from '../testing/kettle-question.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'
import {uniqueTitle} from '../testing/unique-title.ts'

const RAIN_STATEMENT = 'A stray thought about rain'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('save_idea', () => {
  it('saves a Lifecycle Idea as a Spark, with its Questions and Assumptions', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)

    const result = await mcp.callTool({
      name: 'save_idea',
      arguments: {
        title: uniqueTitle(),
        coreStatement: KETTLE_STATEMENT,
        ideaType: 'software',
        questions: [KETTLE_QUESTION],
        assumptions: [KETTLE_ASSUMPTION]
      }
    })

    expect(result.isError).not.toBe(true)
    expect(ideaSchema.parse(result.structuredContent)).toMatchObject({
      coreStatement: KETTLE_STATEMENT,
      ideaType: 'software',
      stage: 'spark',
      version: 1,
      questions: [{text: KETTLE_QUESTION, blocking: false, answer: null}],
      assumptions: [{text: KETTLE_ASSUMPTION, state: 'untested', note: null}],
      contributions: [
        {kind: 'captured'},
        {kind: 'question-added', body: KETTLE_QUESTION},
        {kind: 'assumption-added', body: KETTLE_ASSUMPTION}
      ]
    })
    await mcp.close()
  })

  it('saves the Scale it is given and records it for the Account and the Agent', async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app)
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )

    const result = await mcp.callTool({
      name: 'save_idea',
      arguments: {
        title: uniqueTitle(),
        coreStatement: KETTLE_STATEMENT,
        ideaType: 'software',
        scale: 'small'
      }
    })

    const kettle = ideaSchema.parse(result.structuredContent)
    expect(kettle).toMatchObject({scale: 'small', version: 1})
    expect(kettle.contributions.map(({kind}) => kind)).toEqual([
      'captured',
      'scale-set'
    ])
    expect(kettle.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'scale-set',
        body: 'small',
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
    await mcp.close()
  })

  it('saves an Idea without a Scale when none is given', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)

    const result = await mcp.callTool({
      name: 'save_idea',
      arguments: {
        title: uniqueTitle(),
        coreStatement: KETTLE_STATEMENT,
        ideaType: 'software'
      }
    })

    expect(ideaSchema.parse(result.structuredContent).scale).toBeNull()
    await mcp.close()
  })

  it('attributes the saved Idea to the Account and the Agent that saved it', async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app, {displayName: 'Ada'})
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )

    const result = await mcp.callTool({
      name: 'save_idea',
      arguments: {
        title: uniqueTitle(),
        coreStatement: RAIN_STATEMENT,
        ideaType: 'other'
      }
    })

    expect(ideaSchema.parse(result.structuredContent).contributions).toEqual([
      buildContribution({
        kind: 'captured',
        body: RAIN_STATEMENT,
        accountId: account.id,
        agentClientId: client.client_id
      })
    ])
    await mcp.close()
  })

  it('saves an Other Idea outside the Lifecycle, with no stage', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)

    const result = await mcp.callTool({
      name: 'save_idea',
      arguments: {
        title: uniqueTitle(),
        coreStatement: RAIN_STATEMENT,
        ideaType: 'other'
      }
    })

    expect(ideaSchema.parse(result.structuredContent)).toMatchObject({
      ideaType: 'other',
      stage: null
    })
    await mcp.close()
  })

  it('links the Problems it names', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const problem = problemSchema.parse(
      (
        await mcp.callTool({
          name: 'create_problem',
          arguments: {statement: KETTLE_PROBLEM}
        })
      ).structuredContent
    )

    const result = await mcp.callTool({
      name: 'save_idea',
      arguments: {
        title: uniqueTitle(),
        coreStatement: KETTLE_STATEMENT,
        ideaType: 'software',
        problemIds: [problem.id]
      }
    })

    expect(ideaSchema.parse(result.structuredContent)).toMatchObject({
      problems: [{id: problem.id, statement: KETTLE_PROBLEM}],
      contributions: [
        {kind: 'captured'},
        {kind: 'problem-linked', body: KETTLE_PROBLEM}
      ]
    })
    await mcp.close()
  })

  it('refuses Problem IDs that do not exist as a tool error naming them', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)

    const result = await mcp.callTool({
      name: 'save_idea',
      arguments: {
        title: uniqueTitle(),
        coreStatement: KETTLE_STATEMENT,
        ideaType: 'software',
        problemIds: ['no-such-problem']
      }
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      'No Problem has the id no-such-problem'
    )
    await mcp.close()
  })

  it('saves the Title it is given', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)

    const result = await mcp.callTool({
      name: 'save_idea',
      arguments: {
        title: KETTLE_TITLE,
        coreStatement: KETTLE_STATEMENT,
        ideaType: 'software'
      }
    })

    expect(ideaSchema.parse(result.structuredContent).title).toBe(KETTLE_TITLE)
    await mcp.close()
  })

  it('refuses a Title another Idea holds as a tool error naming that Idea', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT, KETTLE_TITLE)

    const result = await mcp.callTool({
      name: 'save_idea',
      arguments: {
        title: KETTLE_TITLE.toLowerCase(),
        coreStatement: RAIN_STATEMENT,
        ideaType: 'other'
      }
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      `The Idea ${kettle.id} already has the Title`
    )
    await mcp.close()
  })

  it.each([
    [
      'without a Title',
      {coreStatement: KETTLE_STATEMENT, ideaType: 'software'},
      'title'
    ],
    [
      'without an Idea Type',
      {title: KETTLE_TITLE, coreStatement: 'Missing its type'},
      'ideaType'
    ],
    [
      'with an Idea Type outside the list',
      {
        title: KETTLE_TITLE,
        coreStatement: 'Wrong type',
        ideaType: 'gardening'
      },
      'ideaType'
    ],
    [
      'with a Core Statement over 500 characters',
      {
        title: KETTLE_TITLE,
        coreStatement: 'x'.repeat(501),
        ideaType: 'business'
      },
      'coreStatement'
    ],
    [
      'with a blank Core Statement',
      {title: KETTLE_TITLE, coreStatement: '   ', ideaType: 'business'},
      'coreStatement'
    ],
    [
      'with a Scale other than Small or Large',
      {
        title: KETTLE_TITLE,
        coreStatement: KETTLE_STATEMENT,
        ideaType: 'software',
        scale: 'medium'
      },
      'scale'
    ]
  ])(
    'refuses a save %s as a tool error that names the field',
    async (_case, payload, field) => {
      app = buildTestApp()
      const {mcp} = await connectAgentOverMcp(app)

      const result = await mcp.callTool({name: 'save_idea', arguments: payload})

      expect(result.isError).toBe(true)
      expect(JSON.stringify(result.content)).toContain(
        `Invalid arguments for tool save_idea: ${field}:`
      )
      await mcp.close()
    }
  )
})
