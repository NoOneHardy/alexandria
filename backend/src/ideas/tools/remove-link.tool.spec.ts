import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {addLinkOverMcp} from '../testing/add-link-over-mcp.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {getIdeaOverMcp} from '../testing/get-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'

const agent = connectAgentOverMcpInHooks('per-file')

async function saveLinkedIdeas(): Promise<{kettle: Idea; teapot: Idea}> {
  const {mcp} = agent
  const teapot = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
  const kettle = await addLinkOverMcp(
    mcp,
    await saveIdeaOverMcp(mcp, KETTLE_STATEMENT),
    {type: 'builds-on', linkedIdeaId: teapot.id}
  )
  return {kettle, teapot: await getIdeaOverMcp(mcp, teapot.id)}
}

describe('remove_link', () => {
  it('removes the Link from either Idea and attributes the Contribution on both to the Account and the Agent', async () => {
    const {client, mcp} = agent
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const {kettle, teapot} = await saveLinkedIdeas()

    const result = await mcp.callTool({
      name: 'remove_link',
      arguments: {
        ideaId: teapot.id,
        linkId: teapot.links[0]?.id,
        version: teapot.version
      }
    })

    expect(result.isError).not.toBe(true)
    const unlinkedTeapot = ideaSchema.parse(result.structuredContent)
    const unlinkedKettle = await getIdeaOverMcp(mcp, kettle.id)
    expect(unlinkedTeapot).toMatchObject({version: 3, links: []})
    expect(unlinkedKettle).toMatchObject({version: 3, links: []})
    expect(unlinkedTeapot.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'link-removed',
        body: kettle.title,
        linkRelationship: 'built-on-by',
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
    expect(unlinkedKettle.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'link-removed',
        body: teapot.title,
        linkRelationship: 'builds-on',
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
  })

  it('refuses a stale version and an unknown Link, and keeps the Link', async () => {
    const {mcp} = agent
    const {kettle} = await saveLinkedIdeas()
    const removal = {
      ideaId: kettle.id,
      linkId: kettle.links[0]?.id,
      version: kettle.version
    }

    const refusals = [
      {change: {version: 1}, reason: 'changed since it was read'},
      {
        change: {linkId: 'no-such-link'},
        reason: 'has no Link with the id no-such-link'
      }
    ]
    for (const {change, reason} of refusals) {
      const result = await mcp.callTool({
        name: 'remove_link',
        arguments: {...removal, ...change}
      })

      expect(result.isError).toBe(true)
      expect(JSON.stringify(result.content)).toContain(reason)
    }
    expect(await getIdeaOverMcp(mcp, kettle.id)).toEqual(kettle)
  })
})
