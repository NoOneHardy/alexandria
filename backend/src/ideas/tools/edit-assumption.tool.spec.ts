import {ideaSchema} from '@alexandria/common/idea-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {saveIdeaAssumingOverMcp} from '../testing/save-idea-assuming-over-mcp.ts'
import {KETTLE_ASSUMPTION} from '../testing/kettle-assumption.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {REWORDED_KETTLE_ASSUMPTION} from '../testing/reworded-kettle-assumption.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('edit_assumption', () => {
  it("rewrites the Assumption's text and attributes it to the Agent", async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app)
    const {idea, assumptionId} = await saveIdeaAssumingOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      assumption: KETTLE_ASSUMPTION
    })

    const result = await mcp.callTool({
      name: 'edit_assumption',
      arguments: {
        ideaId: idea.id,
        assumptionId,
        text: REWORDED_KETTLE_ASSUMPTION,
        version: 1
      }
    })

    expect(result.isError).not.toBe(true)
    const edited = ideaSchema.parse(result.structuredContent)
    expect(edited.assumptions[0]?.text).toBe(REWORDED_KETTLE_ASSUMPTION)
    expect(edited.contributions.at(-1)).toMatchObject({
      kind: 'assumption-edited',
      body: REWORDED_KETTLE_ASSUMPTION,
      assumptionId,
      agentClientId: client.client_id
    })
    await mcp.close()
  })
})
