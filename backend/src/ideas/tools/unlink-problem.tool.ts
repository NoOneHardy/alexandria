import {ideaAndProblemSchema} from '@alexandria/common/idea-and-problem-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function unlinkProblemTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'unlink_problem',
    {
      title: 'Unlink a Problem from an Idea',
      description:
        'Say that an Idea no longer addresses a Problem. Pass the version of the Idea you last read (from get_idea or save_idea); if the Idea changed since, the unlink is refused and you should read it again. The Problem itself stays in the collection.',
      inputSchema: ideaAndProblemSchema,
      outputSchema: ideaSchema
    },
    (link) => {
      const idea = ideaSchema.parse(ideas.unlinkProblem(actor, link))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
