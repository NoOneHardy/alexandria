import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {uniqueTitle} from '../testing/unique-title.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('shelve', () => {
  it('shelves the Idea and attributes it to the Account and the Agent', async () => {
    const {client, mcp} = agent
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const idea = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const result = await mcp.callTool({
      name: 'shelve_idea',
      arguments: {ideaId: idea.id, version: 1}
    })

    expect(result.isError).not.toBe(true)
    const shelved = ideaSchema.parse(result.structuredContent)
    expect(shelved).toMatchObject({stage: 'shelved', shelvedFrom: 'spark'})
    expect(shelved.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'stage-changed',
        body: 'shelved',
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
  })

  it('refuses an Other Idea as a tool error', async () => {
    const {mcp} = agent
    const idea = ideaSchema.parse(
      (
        await mcp.callTool({
          name: 'save_idea',
          arguments: {
            title: uniqueTitle(),
            coreStatement: 'A stray thought about rain',
            ideaType: 'other'
          }
        })
      ).structuredContent
    )

    const result = await mcp.callTool({
      name: 'shelve_idea',
      arguments: {ideaId: idea.id, version: 1}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain('is of type Other')
  })
})
