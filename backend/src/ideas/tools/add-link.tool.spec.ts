import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {addLinkOverMcp} from '../testing/add-link-over-mcp.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {getIdeaOverMcp} from '../testing/get-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('add_link', () => {
  it('links two Ideas and attributes the Contribution on both to the Account and the Agent', async () => {
    const {client, mcp} = agent
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    const teapot = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const result = await mcp.callTool({
      name: 'add_link',
      arguments: {
        ideaId: kettle.id,
        type: 'builds-on',
        linkedIdeaId: teapot.id,
        version: 1
      }
    })

    expect(result.isError).not.toBe(true)
    const linkedKettle = ideaSchema.parse(result.structuredContent)
    const linkedTeapot = await getIdeaOverMcp(mcp, teapot.id)
    expect(linkedKettle).toMatchObject({
      version: 2,
      links: [
        {
          relationship: 'builds-on',
          linkedIdea: {id: teapot.id, title: teapot.title}
        }
      ]
    })
    expect(linkedTeapot).toMatchObject({
      version: 2,
      links: [
        {
          relationship: 'built-on-by',
          linkedIdea: {id: kettle.id, title: kettle.title}
        }
      ]
    })
    expect(linkedKettle.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'link-added',
        body: teapot.title,
        linkRelationship: 'builds-on',
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
    expect(linkedTeapot.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'link-added',
        body: kettle.title,
        linkRelationship: 'built-on-by',
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
  })

  it('refuses a symmetric Link added again from the other Idea', async () => {
    const {mcp} = agent
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    const teapot = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    const linkedKettle = await addLinkOverMcp(mcp, kettle, {
      type: 'alternative-to',
      linkedIdeaId: teapot.id
    })
    const linkedTeapot = await getIdeaOverMcp(mcp, teapot.id)
    expect(linkedTeapot.links).toEqual([
      {
        id: linkedKettle.links[0]?.id,
        relationship: 'alternative-to',
        linkedIdea: {id: kettle.id, title: kettle.title}
      }
    ])

    const result = await mcp.callTool({
      name: 'add_link',
      arguments: {
        ideaId: teapot.id,
        type: 'alternative-to',
        linkedIdeaId: kettle.id,
        version: linkedTeapot.version
      }
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain('already have this')
    expect(await getIdeaOverMcp(mcp, teapot.id)).toEqual(linkedTeapot)
  })

  it('refuses a Link from an Idea to itself', async () => {
    const {mcp} = agent
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const result = await mcp.callTool({
      name: 'add_link',
      arguments: {
        ideaId: kettle.id,
        type: 'conflicts-with',
        linkedIdeaId: kettle.id,
        version: 1
      }
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      'cannot be linked to itself'
    )
  })

  it('refuses a stale version, an unknown linked Idea and Merged Into, and changes nothing', async () => {
    const {mcp} = agent
    const teapot = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    const cup = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    const kettle = await addLinkOverMcp(
      mcp,
      await saveIdeaOverMcp(mcp, KETTLE_STATEMENT),
      {type: 'builds-on', linkedIdeaId: cup.id}
    )
    const link = {
      ideaId: kettle.id,
      type: 'builds-on',
      linkedIdeaId: teapot.id,
      version: kettle.version
    }

    const refusals = [
      {change: {version: 1}, reason: 'changed since it was read'},
      {
        change: {linkedIdeaId: 'no-such-linked-idea'},
        reason: 'No Idea has the id no-such-linked-idea'
      },
      {change: {type: 'merged-into'}, reason: 'type: Invalid option'}
    ]
    for (const {change, reason} of refusals) {
      const result = await mcp.callTool({
        name: 'add_link',
        arguments: {...link, ...change}
      })

      expect(result.isError).toBe(true)
      expect(JSON.stringify(result.content)).toContain(reason)
    }
    expect(await getIdeaOverMcp(mcp, kettle.id)).toEqual(kettle)
    expect(await getIdeaOverMcp(mcp, teapot.id)).toEqual(teapot)
  })
})
