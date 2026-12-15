import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('set_idea_type', () => {
  it('retypes the Idea to Other, drops its stage and attributes it to the Account and the Agent', async () => {
    const {client, mcp} = agent
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const idea = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const result = await mcp.callTool({
      name: 'set_idea_type',
      arguments: {ideaId: idea.id, ideaType: 'other', version: 1}
    })

    expect(result.isError).not.toBe(true)
    const other = ideaSchema.parse(result.structuredContent)
    expect(other).toMatchObject({ideaType: 'other', stage: null})
    expect(other.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'type-changed',
        body: 'other',
        previousBody: 'software',
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
  })

  it('refuses a stale version as a tool error', async () => {
    const {mcp} = agent
    const idea = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    await mcp.callTool({
      name: 'set_idea_type',
      arguments: {ideaId: idea.id, ideaType: 'business', version: 1}
    })

    const result = await mcp.callTool({
      name: 'set_idea_type',
      arguments: {ideaId: idea.id, ideaType: 'other', version: 1}
    })

    expect(result.isError).toBe(true)
  })
})
