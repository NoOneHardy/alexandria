import {ideaIdSchema} from '@alexandria/common/idea-id-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {Ideas} from '../models/ideas.ts'

export function getIdeaTool(server: McpServer, ideas: Ideas): void {
  server.registerTool(
    'get_idea',
    {
      title: 'Get an Idea',
      description:
        'Read one Idea with its linked Problems, its Questions (each Blocking or not, with its answer or null while open), its Contributions, its stage, the missingRequirements it still lacks for the next stage, and its current version. Changes to an Idea need that version.',
      inputSchema: ideaIdSchema,
      outputSchema: ideaSchema
    },
    ({ideaId}) => {
      const idea = ideaSchema.parse(ideas.get(ideaId))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
