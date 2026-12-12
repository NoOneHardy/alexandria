import {ideaSchema} from '@alexandria/common/idea-schema'
import {moveStageSchema} from '@alexandria/common/move-stage-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function moveStageTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'move_stage',
    {
      title: "Move an Idea's stage",
      description:
        'Move an Idea to another stage of its Lifecycle: forward to the next stage once its missingRequirements (from get_idea) are met, or back to any earlier stage at any time. A move forward that still misses a requirement is refused with the list of what is missing; help the person supply it instead of retrying. Other-type Ideas have no stage, a Shelved Idea must be revived first with revive_idea, a Ready Idea moves on to Graduated only through graduate_idea, and a Graduated Idea can no longer move. Pass the version of the Idea you last read; if the Idea changed since, the move is refused and you should read it again. Move an Idea forward only when the person agrees it is ready.',
      inputSchema: moveStageSchema,
      outputSchema: ideaSchema
    },
    (move) => {
      const idea = ideaSchema.parse(ideas.moveStage(actor, move))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
