import {ideaSchema} from '@alexandria/common/idea-schema'
import {reviveIdeaSchema} from '@alexandria/common/revive-idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function reviveTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'revive_idea',
    {
      title: 'Revive a Shelved Idea',
      description:
        "Return a Shelved Idea to the stage it left (its shelvedFrom), without checking that stage's requirements; afterwards missingRequirements shows what it still needs to move forward. A Shelved Idea must be revived before move_stage works on it. Pass the version of the Idea you last read; if the Idea changed since, the change is refused and you should read it again.",
      inputSchema: reviveIdeaSchema,
      outputSchema: ideaSchema
    },
    (change) => {
      const idea = ideaSchema.parse(ideas.revive(actor, change))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
