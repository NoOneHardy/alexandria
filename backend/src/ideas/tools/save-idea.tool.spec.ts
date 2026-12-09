import {ideaSchema} from '@alexandria/common/idea-schema'
import {problemSchema} from '@alexandria/common/problem-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'

const KETTLE_STATEMENT = 'A kettle that remembers how each person takes tea'
const KETTLE_QUESTION = 'Who shares a kettle?'
const KETTLE_ASSUMPTION = 'People tell the kettle how they take tea'
const RAIN_STATEMENT = 'A stray thought about rain'
const COLD_TEA = 'Tea goes cold before anyone drinks it'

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
      contributions: [
        {kind: 'captured'},
        {kind: 'question-added', body: KETTLE_QUESTION},
        {kind: 'assumption', body: KETTLE_ASSUMPTION}
      ]
    })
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
      arguments: {coreStatement: RAIN_STATEMENT, ideaType: 'other'}
    })

    expect(ideaSchema.parse(result.structuredContent).contributions).toEqual([
      {
        kind: 'captured',
        body: RAIN_STATEMENT,
        questionId: null,
        accountId: account.id,
        agentClientId: client.client_id
      }
    ])
    await mcp.close()
  })

  it('saves an Other Idea outside the Lifecycle, with no stage', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)

    const result = await mcp.callTool({
      name: 'save_idea',
      arguments: {coreStatement: RAIN_STATEMENT, ideaType: 'other'}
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
          arguments: {statement: COLD_TEA}
        })
      ).structuredContent
    )

    const result = await mcp.callTool({
      name: 'save_idea',
      arguments: {
        coreStatement: KETTLE_STATEMENT,
        ideaType: 'software',
        problemIds: [problem.id]
      }
    })

    expect(ideaSchema.parse(result.structuredContent)).toMatchObject({
      problems: [{id: problem.id, statement: COLD_TEA}],
      contributions: [
        {kind: 'captured'},
        {kind: 'problem-linked', body: COLD_TEA}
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

  it.each([
    ['without an Idea Type', {coreStatement: 'Missing its type'}, 'ideaType'],
    [
      'with an Idea Type outside the list',
      {coreStatement: 'Wrong type', ideaType: 'gardening'},
      'ideaType'
    ],
    [
      'with a Core Statement over 500 characters',
      {coreStatement: 'x'.repeat(501), ideaType: 'business'},
      'coreStatement'
    ],
    [
      'with a blank Core Statement',
      {coreStatement: '   ', ideaType: 'business'},
      'coreStatement'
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
