import {graduateIdeaSchema} from '@alexandria/common/graduate-idea-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function graduateTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'graduate_idea',
    {
      title: 'Graduate an Idea',
      description:
        "Move a Ready Idea to Graduated, the final stage, once its work continues somewhere else. Pass link: the http(s) URL of where the work continues, such as a repository, issue or document; ask the person for it rather than guessing. Graduation also checks the Ready requirements again and refuses with what is missing. A Ready Idea already has a handOffBrief, a Markdown summary of the Idea without the link: read it with get_idea and use it to start the work, for example as a repository README or first issue, then Graduate the Idea with the link to that work when the person asks. The result's handOffBrief is that summary with the link, stored as it was at Graduation. To keep a richer Hand-off Brief you wrote with the person, attach it with attach_hand_off_brief; the generated one stays beside it. A Graduated Idea cannot change stage, be Shelved or be retyped, and it cannot Graduate again. Graduate only when the person asks. Pass the version of the Idea you last read; if the Idea changed since, the change is refused and you should read it again.",
      inputSchema: graduateIdeaSchema,
      outputSchema: ideaSchema
    },
    (change) => {
      const idea = ideaSchema.parse(ideas.graduate(actor, change))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
