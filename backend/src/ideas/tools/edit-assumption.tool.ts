import {editAssumptionSchema} from '@alexandria/common/edit-assumption-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function editAssumptionTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'edit_assumption',
    {
      title: 'Reword an Assumption',
      description:
        "Rewrite the text of one of an Idea's Assumptions when its wording is wrong or unclear. Its state and note stay as they are. Pass the version of the Idea you last read; if the Idea changed since, the edit is refused and you should read it again.",
      inputSchema: editAssumptionSchema,
      outputSchema: ideaSchema
    },
    (edit) => {
      const idea = ideaSchema.parse(ideas.editAssumption(actor, edit))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
