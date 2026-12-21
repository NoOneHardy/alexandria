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
        "List the Proposals agents made, in the order they were made, each with its state: open while it waits for a person, then approved or rejected, or stale once a conflicting change overtook it. A core-statement-rewrite has the ideaId and ideaTitle of its Idea, and turns stale when that Idea's Core Statement changes or the Idea is merged or deleted. A merge has the originals it would Merge, each with its id and title, and the title, coreStatement and ideaType of the new Idea; it turns stale when an original is merged, deleted, Graduated or retyped to Other. An approved Proposal has the approvedCoreStatement, and an approved merge the approvedTitle, which the person may have edited; a rejected one has the rejectionReason if the person gave one. A deleted Idea has no id here but keeps its Title. Pass state to keep only the Proposals in that state.",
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
