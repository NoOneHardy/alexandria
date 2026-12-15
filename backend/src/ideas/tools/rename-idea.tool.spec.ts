import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'
import {uniqueTitle} from '../testing/unique-title.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {KETTLE_TITLE} from '../testing/kettle-title.ts'
import {RENAMED_KETTLE_TITLE} from '../testing/renamed-kettle-title.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('rename_idea', () => {
  it('renames the Idea and attributes it to the Account and the Agent', async () => {
    const {client, mcp} = agent
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const idea = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT, KETTLE_TITLE)

    const result = await mcp.callTool({
      name: 'rename_idea',
      arguments: {ideaId: idea.id, title: RENAMED_KETTLE_TITLE, version: 1}
    })

    expect(result.isError).not.toBe(true)
    const renamed = ideaSchema.parse(result.structuredContent)
    expect(renamed.title).toBe(RENAMED_KETTLE_TITLE)
    expect(renamed.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'title-changed',
        body: RENAMED_KETTLE_TITLE,
        previousBody: KETTLE_TITLE,
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
  })

  it('refuses a Title another Idea holds as a tool error naming that Idea', async () => {
    const {mcp} = agent
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    const rain = await saveIdeaOverMcp(mcp, 'A stray thought about rain')

    const result = await mcp.callTool({
      name: 'rename_idea',
      arguments: {ideaId: rain.id, title: kettle.title, version: 1}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      `The Idea ${kettle.id} already has the Title`
    )
  })

  it('refuses a stale version as a tool error', async () => {
    const {mcp} = agent
    const idea = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    await mcp.callTool({
      name: 'rename_idea',
      arguments: {ideaId: idea.id, title: uniqueTitle(), version: 1}
    })

    const result = await mcp.callTool({
      name: 'rename_idea',
      arguments: {ideaId: idea.id, title: uniqueTitle(), version: 1}
    })

    expect(result.isError).toBe(true)
  })
})
