import {FIRST_STEP_MAX_LENGTH} from '@alexandria/common/first-step-max-length'
import {ideaSchema} from '@alexandria/common/idea-schema'
import {setFirstStepSchema} from '@alexandria/common/set-first-step-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function setFirstStepTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'set_first_step',
    {
      title: "Set an Idea's First Step",
      description: `Set or rewrite an Idea's First Step: the one concrete action that starts the work on it, such as a call to make or a sketch to draw, in at most ${String(FIRST_STEP_MAX_LENGTH)} characters. A Shaped Idea needs a First Step before it can move to Ready. Agree the step with the person rather than inventing one. Pass the version of the Idea you last read; if the Idea changed since, the change is refused and you should read it again.`,
      inputSchema: setFirstStepSchema,
      outputSchema: ideaSchema
    },
    (change) => {
      const idea = ideaSchema.parse(ideas.setFirstStep(actor, change))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
