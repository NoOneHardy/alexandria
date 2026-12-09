import {ideaSchema} from '@alexandria/common/idea-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {saveIdeaAssumingOverMcp} from '../testing/save-idea-assuming-over-mcp.ts'
import {KETTLE_ASSUMPTION} from '../testing/kettle-assumption.ts'
import {KETTLE_REFUTING_NOTE} from '../testing/kettle-refuting-note.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('set_assumption_state', () => {
  it('marks the Assumption Refuted with a note and attributes it to the Agent', async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app)
    const {idea, assumptionId} = await saveIdeaAssumingOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      assumption: KETTLE_ASSUMPTION
    })

    const result = await mcp.callTool({
      name: 'set_assumption_state',
      arguments: {
        ideaId: idea.id,
        assumptionId,
        state: 'refuted',
        note: KETTLE_REFUTING_NOTE,
        version: 1
      }
    })

    expect(result.isError).not.toBe(true)
    const refuted = ideaSchema.parse(result.structuredContent)
    expect(refuted.assumptions[0]).toMatchObject({
      state: 'refuted',
      note: KETTLE_REFUTING_NOTE
    })
    expect(refuted.contributions.at(-1)).toMatchObject({
      kind: 'assumption-state-changed',
      body: 'refuted',
      assumptionId,
      note: KETTLE_REFUTING_NOTE,
      agentClientId: client.client_id
    })
    await mcp.close()
  })

  it('refuses an unknown Assumption as a tool error', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const {idea} = await saveIdeaAssumingOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      assumption: KETTLE_ASSUMPTION
    })

    const result = await mcp.callTool({
      name: 'set_assumption_state',
      arguments: {
        ideaId: idea.id,
        assumptionId: 'no-such-assumption',
        state: 'confirmed',
        version: 1
      }
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      'has no Assumption with the id no-such-assumption'
    )
    await mcp.close()
  })
})
