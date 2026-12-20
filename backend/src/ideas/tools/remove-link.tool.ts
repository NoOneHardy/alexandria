import {ideaSchema} from '@alexandria/common/idea-schema'
import {removeLinkSchema} from '@alexandria/common/remove-link-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function removeLinkTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'remove_link',
    {
      title: 'Remove a Link between two Ideas',
      description:
        'Remove a wrong Link from both of its Ideas. Pass either Idea with the id of the Link from its links, and the version of that Idea you last read; if the Idea changed since, the removal is refused and you should read it again. The change also raises the version of the Idea at the other end. A merged-into or merged-from Link, or any other Link of an Idea that was merged, cannot be removed. Both Ideas stay in the collection, and their Contributions keep that the Link existed.',
      inputSchema: removeLinkSchema,
      outputSchema: ideaSchema
    },
    (removal) => {
      const idea = ideaSchema.parse(ideas.removeLink(actor, removal))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
