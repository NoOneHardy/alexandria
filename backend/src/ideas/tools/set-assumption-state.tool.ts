import {ideaSchema} from '@alexandria/common/idea-schema'
import {setAssumptionStateSchema} from '@alexandria/common/set-assumption-state-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function setAssumptionStateTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'set_assumption_state',
    {
      title: 'Mark an Assumption Untested, Confirmed or Refuted',
      description:
        "Record what has been learned about one of an Idea's Assumptions: confirmed when it turned out true, refuted when it turned out false, untested to take that back. Give a note saying what showed it; a change without a note clears the note it had. A Refuted Assumption warns that the Idea may need rethinking but never blocks a stage. Pass the version of the Idea you last read; if the Idea changed since, the change is refused and you should read it again.",
      inputSchema: setAssumptionStateSchema,
      outputSchema: ideaSchema
    },
    (change) => {
      const idea = ideaSchema.parse(ideas.setAssumptionState(actor, change))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
