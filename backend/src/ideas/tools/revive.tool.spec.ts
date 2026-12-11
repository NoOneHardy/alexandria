import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('revive', () => {
  it('revives the Idea to the stage it left and attributes it to the Account and the Agent', async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app)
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
    await mcp.close()
  })

  it('refuses a stale version as a tool error', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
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
    await mcp.close()
  })
})
