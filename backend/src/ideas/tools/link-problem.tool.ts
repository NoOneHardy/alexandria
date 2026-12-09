import {ideaAndProblemSchema} from '@alexandria/common/idea-and-problem-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function linkProblemTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'link_problem',
    {
      title: 'Link a Problem to an Idea',
      description:
        'Say that an Idea addresses a Problem. Find the Problem with list_problems, or create it with create_problem, first. Pass the version of the Idea you last read (from get_idea or save_idea); if the Idea changed since, the link is refused and you should read it again. Linking a Problem that is already linked changes nothing.',
      inputSchema: ideaAndProblemSchema,
      outputSchema: ideaSchema
    },
    (link) => {
      const idea = ideaSchema.parse(ideas.linkProblem(actor, link))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
