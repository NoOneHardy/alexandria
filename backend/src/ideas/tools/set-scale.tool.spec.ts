import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('set_scale', () => {
  it('sets the Scale and attributes it to the Account and the Agent', async () => {
    const {client, mcp} = agent
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const idea = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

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
  })

  it('refuses a stale version as a tool error', async () => {
    const {mcp} = agent
    const idea = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    await mcp.callTool({
      name: 'set_scale',
      arguments: {ideaId: idea.id, scale: 'small', version: 1}
    })

    const result = await mcp.callTool({
      name: 'set_scale',
      arguments: {ideaId: idea.id, scale: 'large', version: 1}
    })

    expect(result.isError).toBe(true)
  })
})
