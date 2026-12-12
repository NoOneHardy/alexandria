import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {UNKNOWN_IDEA} from '../testing/unknown-idea.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('set_idea_type', () => {
  it('retypes the Idea to Other, drops its stage and attributes it to the Account and the Agent', async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app)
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
    await mcp.close()
  })

  it('refuses a stale version as a tool error', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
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
    await mcp.close()
  })

  it('refuses an unknown Idea as a tool error', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)

    const result = await mcp.callTool({
      name: 'set_idea_type',
      arguments: {ideaId: UNKNOWN_IDEA.id, ideaType: 'other', version: 1}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      `No Idea has the id ${UNKNOWN_IDEA.id}`
    )
    await mcp.close()
  })
})
