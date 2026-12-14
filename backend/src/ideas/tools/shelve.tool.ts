import {ideaSchema} from '@alexandria/common/idea-schema'
import {shelveIdeaSchema} from '@alexandria/common/shelve-idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function shelveTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'shelve_idea',
    {
      title: 'Shelve an Idea',
      description:
        'Park an Idea deliberately: its stage becomes shelved and shelvedFrom remembers the stage it left, so revive_idea can return it there. Nothing about the Idea is lost. Shelve instead of abandoning an Idea, and only when the person wants it parked; you cannot delete an Idea, only the person can, in Alexandria itself. Other-type Ideas have no stage and Graduated Ideas are final, so neither can be Shelved. Pass the version of the Idea you last read; if the Idea changed since, the change is refused and you should read it again.',
      inputSchema: shelveIdeaSchema,
      outputSchema: ideaSchema
    },
    (change) => {
      const idea = ideaSchema.parse(ideas.shelve(actor, change))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
