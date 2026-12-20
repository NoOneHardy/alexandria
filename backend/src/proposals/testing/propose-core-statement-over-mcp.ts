import {type Proposal, proposalSchema} from '@alexandria/common/proposal-schema'
import type {Client} from '@modelcontextprotocol/client'
import {KETTLE_PROPOSAL_REASON} from './kettle-proposal-reason.ts'

export async function proposeCoreStatementOverMcp(
  mcp: Client,
  ideaId: string,
  coreStatement: string
): Promise<Proposal> {
  return proposalSchema.parse(
    (
      await mcp.callTool({
        name: 'propose_core_statement',
        arguments: {ideaId, coreStatement, reason: KETTLE_PROPOSAL_REASON}
      })
    ).structuredContent
  )
}
