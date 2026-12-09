import {ideaSchema} from '@alexandria/common/idea-schema'
import {setScaleSchema} from '@alexandria/common/set-scale-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function setScaleTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'set_scale',
    {
      title: "Set an Idea's Scale",
      description:
        "Set or change an Idea's Scale: small for something one person or a small team could make, large for something much bigger. An Idea needs a Scale before it can be Shaped. Ask the person which fits when it is not clear. Pass the version of the Idea you last read; if the Idea changed since, the change is refused and you should read it again.",
      inputSchema: setScaleSchema,
      outputSchema: ideaSchema
    },
    (change) => {
      const idea = ideaSchema.parse(ideas.setScale(actor, change))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
