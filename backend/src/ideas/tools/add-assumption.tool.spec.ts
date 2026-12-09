import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {KETTLE_ASSUMPTION} from '../testing/kettle-assumption.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('add_assumption', () => {
  it('adds an Untested Assumption and attributes it to the Account and the Agent', async () => {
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
      name: 'add_assumption',
      arguments: {ideaId: kettle.id, text: KETTLE_ASSUMPTION, version: 1}
    })

    expect(result.isError).not.toBe(true)
    const assuming = ideaSchema.parse(result.structuredContent)
    const [assumption] = assuming.assumptions
    expect(assumption).toMatchObject({
      text: KETTLE_ASSUMPTION,
      state: 'untested',
      note: null
    })
    expect(assuming.contributions.at(-1)).toEqual({
      kind: 'assumption-added',
      body: KETTLE_ASSUMPTION,
      questionId: null,
      assumptionId: assumption?.id,
      note: null,
      accountId: account.id,
      agentClientId: client.client_id
    })
    await mcp.close()
  })

  it(`refuses text longer than ${String(ASSUMPTION_TEXT_MAX_LENGTH)} characters`, async () => {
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
      name: 'add_assumption',
      arguments: {
        ideaId: kettle.id,
        text: 'a'.repeat(ASSUMPTION_TEXT_MAX_LENGTH + 1),
        version: 1
      }
    })

    expect(result.isError).toBe(true)
    await mcp.close()
  })
})
