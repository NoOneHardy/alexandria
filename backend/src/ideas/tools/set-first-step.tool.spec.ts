import {FIRST_STEP_MAX_LENGTH} from '@alexandria/common/first-step-max-length'
import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {KETTLE_FIRST_STEP} from '../testing/kettle-first-step.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {REWRITTEN_KETTLE_FIRST_STEP} from '../testing/rewritten-kettle-first-step.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

async function saveKettle(
  mcp: Awaited<ReturnType<typeof connectAgentOverMcp>>['mcp']
) {
  return ideaSchema.parse(
    (
      await mcp.callTool({
        name: 'save_idea',
        arguments: {coreStatement: KETTLE_STATEMENT, ideaType: 'software'}
      })
    ).structuredContent
  )
}

describe('set_first_step', () => {
  it('sets the First Step and attributes it to the Account and the Agent', async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app)
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const idea = await saveKettle(mcp)

    const result = await mcp.callTool({
      name: 'set_first_step',
      arguments: {ideaId: idea.id, firstStep: KETTLE_FIRST_STEP, version: 1}
    })

    expect(result.isError).not.toBe(true)
    const stepped = ideaSchema.parse(result.structuredContent)
    expect(stepped.firstStep).toBe(KETTLE_FIRST_STEP)
    expect(stepped.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'first-step-set',
        body: KETTLE_FIRST_STEP,
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
    await mcp.close()
  })

  it(`refuses a First Step longer than ${String(FIRST_STEP_MAX_LENGTH)} characters as a tool error`, async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const idea = await saveKettle(mcp)

    const result = await mcp.callTool({
      name: 'set_first_step',
      arguments: {
        ideaId: idea.id,
        firstStep: 'a'.repeat(FIRST_STEP_MAX_LENGTH + 1),
        version: 1
      }
    })

    expect(result.isError).toBe(true)
    await mcp.close()
  })

  it('refuses a stale version as a tool error', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const idea = await saveKettle(mcp)
    await mcp.callTool({
      name: 'set_first_step',
      arguments: {ideaId: idea.id, firstStep: KETTLE_FIRST_STEP, version: 1}
    })

    const result = await mcp.callTool({
      name: 'set_first_step',
      arguments: {
        ideaId: idea.id,
        firstStep: REWRITTEN_KETTLE_FIRST_STEP,
        version: 1
      }
    })

    expect(result.isError).toBe(true)
    await mcp.close()
  })
})
