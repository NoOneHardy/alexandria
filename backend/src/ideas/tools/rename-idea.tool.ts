import {ideaSchema} from '@alexandria/common/idea-schema'
import {renameIdeaSchema} from '@alexandria/common/rename-idea-schema'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import type {Ideas} from '../models/ideas.ts'

export function renameIdeaTool(
  server: McpServer,
  actor: AgentActor,
  ideas: Ideas
): void {
  server.registerTool(
    'rename_idea',
    {
      title: 'Rename an Idea',
      description: `Change an Idea's Title: a few words that name it, not a sentence, in at most ${String(TITLE_MAX_LENGTH)} characters. Titles are unique regardless of case; if another Idea holds the Title, the rename is refused with that Idea's id, so choose another Title or look at that Idea in case it is a duplicate. You may rename any Idea at any stage, for example to replace a placeholder Title such as "Title 0". Pass the version of the Idea you last read; if the Idea changed since, the change is refused and you should read it again.`,
      inputSchema: renameIdeaSchema,
      outputSchema: ideaSchema
    },
    (change) => {
      const idea = ideaSchema.parse(ideas.rename(actor, change))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
