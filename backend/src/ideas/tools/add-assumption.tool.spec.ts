import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {KETTLE_ASSUMPTION} from '../testing/kettle-assumption.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('add_assumption', () => {
  it('adds an Untested Assumption and attributes it to the Account and the Agent', async () => {
    const {client, mcp} = agent
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const result = await mcp.callTool({
      name: 'add_assumption',
      arguments: {ideaId: kettle.id, text: KETTLE_ASSUMPTION, version: 1}
    })

    expect(result.isError).not.toBe(true)
    const assuming = ideaSchema.parse(result.structuredContent)
    const [assumption] = assuming.assumptions
    if (assumption === undefined) {
      throw new Error('The Assumption was not added')
    }
    expect(assumption).toMatchObject({
      text: KETTLE_ASSUMPTION,
      state: 'untested',
      note: null
    })
    expect(assuming.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'assumption-added',
        body: KETTLE_ASSUMPTION,
        assumptionId: assumption.id,
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
  })

  it(`refuses text longer than ${String(ASSUMPTION_TEXT_MAX_LENGTH)} characters`, async () => {
    const {mcp} = agent
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const result = await mcp.callTool({
      name: 'add_assumption',
      arguments: {
        ideaId: kettle.id,
        text: 'a'.repeat(ASSUMPTION_TEXT_MAX_LENGTH + 1),
        version: 1
      }
    })

    expect(result.isError).toBe(true)
  })
})
