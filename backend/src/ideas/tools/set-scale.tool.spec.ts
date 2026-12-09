import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('set_scale', () => {
  it('sets the Scale and attributes it to the Account and the Agent', async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app)
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const idea = ideaSchema.parse(
      (
        await mcp.callTool({
          name: 'save_idea',
          arguments: {coreStatement: KETTLE_STATEMENT, ideaType: 'software'}
        })
      ).structuredContent
    )

    const result = await mcp.callTool({
      name: 'set_scale',
      arguments: {ideaId: idea.id, scale: 'large', version: 1}
    })

    expect(result.isError).not.toBe(true)
    const large = ideaSchema.parse(result.structuredContent)
    expect(large.scale).toBe('large')
    expect(large.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'scale-set',
        body: 'large',
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
    await mcp.close()
  })

  it('refuses a stale version as a tool error', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const idea = ideaSchema.parse(
      (
        await mcp.callTool({
          name: 'save_idea',
          arguments: {coreStatement: KETTLE_STATEMENT, ideaType: 'software'}
        })
      ).structuredContent
    )
    await mcp.callTool({
      name: 'set_scale',
      arguments: {ideaId: idea.id, scale: 'small', version: 1}
    })

    const result = await mcp.callTool({
      name: 'set_scale',
      arguments: {ideaId: idea.id, scale: 'large', version: 1}
    })

    expect(result.isError).toBe(true)
    await mcp.close()
  })
})
