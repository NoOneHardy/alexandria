import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import {ideaWithOpenProposalsSchema} from '@alexandria/common/idea-with-open-proposals-schema'
import {PROPOSAL_REASON_MAX_LENGTH} from '@alexandria/common/proposal-reason-max-length'
import {proposalSchema} from '@alexandria/common/proposal-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import {describe, expect, it} from 'vitest'
import {KETTLE_STATEMENT} from '../../ideas/testing/kettle-statement.ts'
import {REWRITTEN_KETTLE_STATEMENT} from '../../ideas/testing/rewritten-kettle-statement.ts'
import {saveIdeaOverMcp} from '../../ideas/testing/save-idea-over-mcp.ts'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {KETTLE_PROPOSAL_REASON} from '../testing/kettle-proposal-reason.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('propose_core_statement', () => {
  it('creates an open Proposal attributed to the Account and the Agent, and rewrites nothing', async () => {
    const {client, mcp} = agent
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const result = await mcp.callTool({
      name: 'propose_core_statement',
      arguments: {
        ideaId: kettle.id,
        coreStatement: ` ${REWRITTEN_KETTLE_STATEMENT} `,
        reason: ` ${KETTLE_PROPOSAL_REASON} `
      }
    })

    expect(result.isError).not.toBe(true)
    const proposal = proposalSchema.parse(result.structuredContent)
    expect(proposal).toEqual({
      id: expect.any(String) as string,
      kind: 'core-statement-rewrite',
      state: 'open',
      ideaId: kettle.id,
      ideaTitle: kettle.title,
      coreStatement: REWRITTEN_KETTLE_STATEMENT,
      reason: KETTLE_PROPOSAL_REASON,
      accountId: account.id,
      accountName: account.displayName,
      agentClientId: client.client_id,
      agentName: 'Claude',
      createdAt: expect.any(String) as string,
      approvedCoreStatement: null,
      rejectionReason: null,
      decidingAccountId: null,
      decidingAccountName: null,
      decidedAt: null
    })
    const read = await mcp.callTool({
      name: 'get_idea',
      arguments: {ideaId: kettle.id}
    })
    expect(ideaWithOpenProposalsSchema.parse(read.structuredContent)).toEqual({
      ...kettle,
      openProposals: [proposal]
    })
  })

  it.each([
    ['no reason', {reason: undefined}],
    ['a blank reason', {reason: '  '}],
    ['a too long reason', {reason: 'a'.repeat(PROPOSAL_REASON_MAX_LENGTH + 1)}],
    ['a blank Core Statement', {coreStatement: '  '}],
    [
      'a too long Core Statement',
      {coreStatement: 'a'.repeat(CORE_STATEMENT_MAX_LENGTH + 1)}
    ]
  ])('refuses %s', async (_, change) => {
    const {mcp} = agent
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const result = await mcp.callTool({
      name: 'propose_core_statement',
      arguments: {
        ideaId: kettle.id,
        coreStatement: REWRITTEN_KETTLE_STATEMENT,
        reason: KETTLE_PROPOSAL_REASON,
        ...change
      }
    })

    expect(result.isError).toBe(true)
  })

  it(`accepts a reason of ${String(PROPOSAL_REASON_MAX_LENGTH)} characters`, async () => {
    const {mcp} = agent
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const result = await mcp.callTool({
      name: 'propose_core_statement',
      arguments: {
        ideaId: kettle.id,
        coreStatement: REWRITTEN_KETTLE_STATEMENT,
        reason: 'a'.repeat(PROPOSAL_REASON_MAX_LENGTH)
      }
    })

    expect(result.isError).not.toBe(true)
  })
})
