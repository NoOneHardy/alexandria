import {addAssumptionSchema} from '@alexandria/common/add-assumption-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function addAssumptionTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'add_assumption',
    {
      title: 'Add an Assumption to an Idea',
      description:
        'Record something an Idea takes for granted, as one short statement. Add the assumptions you notice while discussing an Idea, so they can be tested later. A new Assumption is Untested; mark it Confirmed or Refuted with set_assumption_state once something is learned. Pass the version of the Idea you last read; if the Idea changed since, the Assumption is refused and you should read it again.',
      inputSchema: addAssumptionSchema,
      outputSchema: ideaSchema
    },
    (assumption) => {
      const idea = ideaSchema.parse(ideas.addAssumption(actor, assumption))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
