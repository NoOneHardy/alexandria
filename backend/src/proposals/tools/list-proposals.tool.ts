import {listProposalsOutputSchema} from '@alexandria/common/list-proposals-output-schema'
import {listProposalsQuerySchema} from '@alexandria/common/list-proposals-query-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {Proposals} from '../models/proposals.ts'

export function listProposalsTool(
  server: McpServer,
  proposals: Proposals
): void {
  server.registerTool(
    'list_proposals',
    {
      title: 'List Proposals',
      description:
        "List the Proposals agents made, in the order they were made, each with its state: open while it waits for a person, then approved or rejected, or stale once its Idea's Core Statement changed or the Idea was merged or deleted. An approved one has the approvedCoreStatement, which the person may have edited; a rejected one has the rejectionReason if the person gave one. A Proposal for a deleted Idea has no ideaId but keeps its ideaTitle. Pass state to keep only the Proposals in that state.",
      inputSchema: listProposalsQuerySchema,
      outputSchema: listProposalsOutputSchema
    },
    (query) => {
      const listed = listProposalsOutputSchema.parse({
        proposals: proposals.list(query)
      })
      return {
        content: [{type: 'text', text: JSON.stringify(listed)}],
        structuredContent: listed
      }
    }
  )
}
