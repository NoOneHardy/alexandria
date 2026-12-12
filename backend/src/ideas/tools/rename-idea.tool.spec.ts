import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {KETTLE_TITLE} from '../testing/kettle-title.ts'
import {RENAMED_KETTLE_TITLE} from '../testing/renamed-kettle-title.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('rename_idea', () => {
  it('renames the Idea and attributes it to the Account and the Agent', async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app)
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
    await mcp.close()
  })

  it('refuses a Title another Idea holds as a tool error naming that Idea', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT, KETTLE_TITLE)
    const rain = await saveIdeaOverMcp(mcp, 'A stray thought about rain')

    const result = await mcp.callTool({
      name: 'rename_idea',
      arguments: {ideaId: rain.id, title: KETTLE_TITLE, version: 1}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      `The Idea ${kettle.id} already has the Title`
    )
    await mcp.close()
  })

  it('refuses a stale version as a tool error', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const idea = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT, KETTLE_TITLE)
    await mcp.callTool({
      name: 'rename_idea',
      arguments: {ideaId: idea.id, title: RENAMED_KETTLE_TITLE, version: 1}
    })

    const result = await mcp.callTool({
      name: 'rename_idea',
      arguments: {ideaId: idea.id, title: 'Third kettle name', version: 1}
    })

    expect(result.isError).toBe(true)
    await mcp.close()
  })
})
