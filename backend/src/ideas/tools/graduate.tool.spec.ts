import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {KETTLE_REPOSITORY_LINK} from '../testing/kettle-repository-link.ts'
import {saveReadyIdeaOverMcp} from '../testing/save-ready-idea-over-mcp.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('graduate_idea', () => {
  it('graduates a Ready Idea, returns its Hand-off Brief and attributes it to the Account and the Agent', async () => {
    const {client, mcp} = agent
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const ready = await saveReadyIdeaOverMcp(mcp)

    const result = await mcp.callTool({
      name: 'graduate_idea',
      arguments: {
        ideaId: ready.id,
        link: KETTLE_REPOSITORY_LINK,
        version: ready.version
      }
    })

    expect(result.isError).not.toBe(true)
    const graduated = ideaSchema.parse(result.structuredContent)
    expect(graduated).toMatchObject({
      stage: 'graduated',
      graduationLink: KETTLE_REPOSITORY_LINK
    })
    expect(graduated.handOffBrief).toContain(
      `## Graduation Link\n\n<${KETTLE_REPOSITORY_LINK}>`
    )
    expect(graduated.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'graduated',
        body: KETTLE_REPOSITORY_LINK,
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
  })

  it('refuses a link that is not http(s) as a tool error', async () => {
    const {mcp} = agent
    const ready = await saveReadyIdeaOverMcp(mcp)

    const result = await mcp.callTool({
      name: 'graduate_idea',
      arguments: {
        ideaId: ready.id,
        link: 'ftp://example.com/tea-kettle',
        version: ready.version
      }
    })

    expect(result.isError).toBe(true)
  })

  it('refuses a second Graduation as a tool error', async () => {
    const {mcp} = agent
    const ready = await saveReadyIdeaOverMcp(mcp)
    const arguments_ = {ideaId: ready.id, link: KETTLE_REPOSITORY_LINK}
    await mcp.callTool({
      name: 'graduate_idea',
      arguments: {...arguments_, version: ready.version}
    })

    const result = await mcp.callTool({
      name: 'graduate_idea',
      arguments: {...arguments_, version: ready.version + 1}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain('has Graduated')
  })
})
