import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'

const KETTLE_STATEMENT = 'A kettle that remembers how each person takes tea'
const HOW_HOT = 'How hot is too hot?'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('add_question', () => {
  it('adds a Blocking Question and attributes it to the Account and the Agent', async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app)
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const kettle = ideaSchema.parse(
      (
        await mcp.callTool({
          name: 'save_idea',
          arguments: {coreStatement: KETTLE_STATEMENT, ideaType: 'software'}
        })
      ).structuredContent
    )

    const result = await mcp.callTool({
      name: 'add_question',
      arguments: {ideaId: kettle.id, text: HOW_HOT, blocking: true, version: 1}
    })

    expect(result.isError).not.toBe(true)
    const asked = ideaSchema.parse(result.structuredContent)
    const [question] = asked.questions
    expect(question).toMatchObject({text: HOW_HOT, blocking: true})
    expect(asked.contributions.at(-1)).toEqual({
      kind: 'question-added',
      body: HOW_HOT,
      questionId: question?.id,
      accountId: account.id,
      agentClientId: client.client_id
    })
    await mcp.close()
  })

  it('refuses a Question for a stale version as a tool error', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const kettle = ideaSchema.parse(
      (
        await mcp.callTool({
          name: 'save_idea',
          arguments: {coreStatement: KETTLE_STATEMENT, ideaType: 'software'}
        })
      ).structuredContent
    )

    const result = await mcp.callTool({
      name: 'add_question',
      arguments: {ideaId: kettle.id, text: HOW_HOT, version: 2}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      'The Idea changed since it was read'
    )
    await mcp.close()
  })
})
