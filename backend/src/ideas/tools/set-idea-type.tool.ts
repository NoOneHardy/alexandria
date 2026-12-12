import {ideaSchema} from '@alexandria/common/idea-schema'
import {setIdeaTypeSchema} from '@alexandria/common/set-idea-type-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function setIdeaTypeTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'set_idea_type',
    {
      title: "Change an Idea's Idea Type",
      description:
        "Change an Idea's ideaType, for example to correct a mistyped Idea. An other Idea retyped to software, physical-product, business or creative-work enters the Lifecycle as a Spark. An Idea retyped to other leaves the Lifecycle: it loses its stage, and a Shelved Idea loses the stage it was Shelved from, but its Scale, First Step, Problems, Questions and Assumptions stay, so retyping it back restores them. A Graduated Idea cannot be retyped. Retype only when the person agrees. Pass the version of the Idea you last read; if the Idea changed since, the change is refused and you should read it again.",
      inputSchema: setIdeaTypeSchema,
      outputSchema: ideaSchema
    },
    (change) => {
      const idea = ideaSchema.parse(ideas.setIdeaType(actor, change))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
