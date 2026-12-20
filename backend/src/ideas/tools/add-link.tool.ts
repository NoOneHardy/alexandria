import {addLinkSchema} from '@alexandria/common/add-link-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function addLinkTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'add_link',
    {
      title: 'Link an Idea to another Idea',
      description:
        'Connect two Ideas with a typed Link: builds-on when the Idea extends or depends on the linked Idea, alternative-to when they compete to solve the same thing, conflicts-with when both cannot hold. Builds On has a direction: the linked Idea then has the relationship built-on-by. With the other two, both Ideas have the same relationship, so add them from one Idea only. A Link that already exists, one from an Idea to itself, or one with an Idea that was merged (it has a mergedIntoTitle), is refused. Pass the version of the Idea you last read; if the Idea changed since, the Link is refused and you should read it again. The change also raises the version of the linked Idea. Merged Into cannot be added: only a Merge creates it.',
      inputSchema: addLinkSchema,
      outputSchema: ideaSchema
    },
    (link) => {
      const idea = ideaSchema.parse(ideas.addLink(actor, link))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
