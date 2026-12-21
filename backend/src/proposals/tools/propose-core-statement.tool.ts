import {coreStatementProposalSchema} from '@alexandria/common/core-statement-proposal-schema'
import {proposeCoreStatementSchema} from '@alexandria/common/propose-core-statement-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Proposals} from '../models/proposals.ts'

export function proposeCoreStatementTool(
  server: McpServer,
  actor: AgentActor,
  proposals: Proposals
): void {
  server.registerTool(
    'propose_core_statement',
    {
      title: 'Propose a Core Statement',
      description:
        "Propose a rewrite of an Idea's Core Statement, with the reason it is better. Nothing changes until a person approves the Proposal; they may edit the Core Statement first, or reject it. A Proposal never expires, but it turns stale when the Core Statement changes before it is decided, or the Idea is merged or deleted. One for an Idea that was merged already (it has a mergedIntoTitle) is refused. Read get_idea first: its openProposals show what is already proposed, and its Contributions why earlier Proposals were rejected. Follow up with list_proposals.",
      inputSchema: proposeCoreStatementSchema,
      outputSchema: coreStatementProposalSchema
    },
    (proposed) => {
      const proposal = coreStatementProposalSchema.parse(
        proposals.proposeCoreStatement(actor, proposed)
      )
      return {
        content: [{type: 'text', text: JSON.stringify(proposal)}],
        structuredContent: proposal
      }
    }
  )
}
