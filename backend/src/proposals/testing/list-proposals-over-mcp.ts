import {listProposalsOutputSchema} from '@alexandria/common/list-proposals-output-schema'
import type {ListProposalsQuery} from '@alexandria/common/list-proposals-query-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {Client} from '@modelcontextprotocol/client'

export async function listProposalsOverMcp(
  mcp: Client,
  query: ListProposalsQuery = {}
): Promise<Proposal[]> {
  return listProposalsOutputSchema.parse(
    (await mcp.callTool({name: 'list_proposals', arguments: {...query}}))
      .structuredContent
  ).proposals
}
