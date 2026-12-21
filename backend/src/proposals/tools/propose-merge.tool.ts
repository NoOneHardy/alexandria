import {mergeProposalSchema} from '@alexandria/common/merge-proposal-schema'
import {proposeMergeSchema} from '@alexandria/common/propose-merge-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Proposals} from '../models/proposals.ts'

export function proposeMergeTool(
  server: McpServer,
  actor: AgentActor,
  proposals: Proposals
): void {
  server.registerTool(
    'propose_merge',
    {
      title: 'Propose a Merge',
      description:
        'Propose to Merge two or more overlapping Ideas into a new Spark, with its Title, Core Statement and Idea Type, and the reason they belong together. Nothing changes until a person approves the Proposal; they may edit the Title or the Core Statement first, or reject it. Approved, the new Idea inherits the Problems, unanswered Questions and Assumptions the Ideas have by then, and the Ideas stay as frozen records. No other Idea may hold the Title at that point, and the Ideas to Merge keep theirs, so suggest a new one. Ideas of type Other, Graduated Ideas and Ideas that were merged already (they have a mergedIntoTitle) are refused. A Proposal never expires, but it turns stale once one of its Ideas is merged, deleted, Graduated or retyped to Other. Read get_idea for each Idea first: its openProposals show what is already proposed, and its Contributions why earlier Proposals were rejected. Follow up with list_proposals.',
      inputSchema: proposeMergeSchema,
      outputSchema: mergeProposalSchema
    },
    (proposed) => {
      const proposal = mergeProposalSchema.parse(
        proposals.proposeMerge(actor, proposed)
      )
      return {
        content: [{type: 'text', text: JSON.stringify(proposal)}],
        structuredContent: proposal
      }
    }
  )
}
