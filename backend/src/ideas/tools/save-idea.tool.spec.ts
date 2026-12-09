import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgent} from '../../auth/authorization-server/testing/connect-agent.ts'
import {connectMcpClient} from '../../mcp/testing/connect-mcp-client.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('save_idea', () => {
  it('saves a Lifecycle Idea as a Spark, with its Questions and Assumptions', async () => {
    app = buildTestApp()
    const {accessToken} = await connectAgent(app)
    const mcp = await connectMcpClient(app, accessToken)

    const result = await mcp.callTool({
      name: 'save_idea',
      arguments: {
        coreStatement: 'A kettle that remembers how each person takes tea',
        ideaType: 'software',
        questions: ['Who shares a kettle?'],
        assumptions: ['People tell the kettle how they take tea']
      }
    })

    expect(result.isError).not.toBe(true)
    expect(ideaSchema.parse(result.structuredContent)).toMatchObject({
      coreStatement: 'A kettle that remembers how each person takes tea',
      ideaType: 'software',
      stage: 'spark',
      version: 1,
      contributions: [
        {kind: 'captured'},
        {kind: 'question', body: 'Who shares a kettle?'},
        {kind: 'assumption', body: 'People tell the kettle how they take tea'}
      ]
    })
    await mcp.close()
  })

  it('attributes the saved Idea to the Account and the Agent that saved it', async () => {
    app = buildTestApp()
    const {client, accessToken} = await connectAgent(app, {
      metadata: {client_name: 'Claude'},
      displayName: 'Ada'
    })
    const mcp = await connectMcpClient(app, accessToken)
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )

    const result = await mcp.callTool({
      name: 'save_idea',
      arguments: {
        coreStatement: 'A stray thought about rain',
        ideaType: 'other'
      }
    })

    expect(ideaSchema.parse(result.structuredContent).contributions).toEqual([
      {
        kind: 'captured',
        body: 'A stray thought about rain',
        accountId: account.id,
        agentClientId: client.client_id
      }
    ])
    await mcp.close()
  })

  it('saves an Other Idea outside the Lifecycle, with no stage', async () => {
    app = buildTestApp()
    const {accessToken} = await connectAgent(app)
    const mcp = await connectMcpClient(app, accessToken)

    const result = await mcp.callTool({
      name: 'save_idea',
      arguments: {
        coreStatement: 'A stray thought about rain',
        ideaType: 'other'
      }
    })

    expect(ideaSchema.parse(result.structuredContent)).toMatchObject({
      ideaType: 'other',
      stage: null
    })
    await mcp.close()
  })

  it.each([
    ['without an Idea Type', {coreStatement: 'Missing its type'}],
    [
      'with an Idea Type outside the list',
      {coreStatement: 'Wrong type', ideaType: 'gardening'}
    ],
    [
      'with a Core Statement over 500 characters',
      {coreStatement: 'x'.repeat(501), ideaType: 'business'}
    ],
    [
      'with a blank Core Statement',
      {coreStatement: '   ', ideaType: 'business'}
    ]
  ])('refuses a save %s as a tool error', async (_case, payload) => {
    app = buildTestApp()
    const {accessToken} = await connectAgent(app)
    const mcp = await connectMcpClient(app, accessToken)

    const result = await mcp.callTool({
      name: 'save_idea',
      arguments: payload
    })

    expect(result.isError).toBe(true)
    await mcp.close()
  })
})
