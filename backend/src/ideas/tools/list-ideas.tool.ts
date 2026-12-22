import {listIdeasOutputSchema} from '@alexandria/common/list-ideas-output-schema'
import {listIdeasQuerySchema} from '@alexandria/common/list-ideas-query-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {Ideas} from '../models/ideas.ts'

export function listIdeasTool(server: McpServer, ideas: Ideas): void {
  server.registerTool(
    'list_ideas',
    {
      title: 'List Ideas',
      description:
        'List the Ideas in the collection, in the order they were captured, each with only its id, title, coreStatement, ideaType, stage, scale, firstStep, mergedIntoTitle and version. get_idea returns the rest, such as its Problems, Questions, Contributions and Hand-off Brief. One with a mergedIntoTitle was merged into the Idea of that Title and can no longer change. Pass stage to keep only the Ideas at that stage; Other-type Ideas have no stage, so a stage filter leaves them out. Pass search to keep only the Ideas whose title, coreStatement or firstStep contains it, ignoring case. Pass ideaType to keep only the Ideas of that Idea Type, and problemId, from list_problems, to keep only the Ideas linked to that Problem. Filters combine: an Idea is listed only if it passes every one given. List before save_idea to find an Idea the person may mean, or one that already says the same.',
      inputSchema: listIdeasQuerySchema,
      outputSchema: listIdeasOutputSchema
    },
    (query) => {
      const listed = listIdeasOutputSchema.parse({ideas: ideas.list(query)})
      return {
        content: [{type: 'text', text: JSON.stringify(listed)}],
        structuredContent: listed
      }
    }
  )
}
