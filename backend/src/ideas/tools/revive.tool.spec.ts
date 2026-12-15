import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('revive', () => {
  it('revives the Idea to the stage it left and attributes it to the Account and the Agent', async () => {
    const {client, mcp} = agent
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const idea = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    await mcp.callTool({
      name: 'shelve_idea',
      arguments: {ideaId: idea.id, version: 1}
    })

    const result = await mcp.callTool({
      name: 'revive_idea',
      arguments: {ideaId: idea.id, version: 2}
    })

    expect(result.isError).not.toBe(true)
    const revived = ideaSchema.parse(result.structuredContent)
    expect(revived).toMatchObject({stage: 'spark', shelvedFrom: null})
    expect(revived.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'stage-changed',
        body: 'spark',
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
  })

  it('refuses a stale version as a tool error', async () => {
    const {mcp} = agent
    const idea = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    await mcp.callTool({
      name: 'shelve_idea',
      arguments: {ideaId: idea.id, version: 1}
    })

    const result = await mcp.callTool({
      name: 'revive_idea',
      arguments: {ideaId: idea.id, version: 1}
    })

    expect(result.isError).toBe(true)
  })
})
