import {listProblemsOutputSchema} from '@alexandria/common/list-problems-output-schema'
import {listProblemsQuerySchema} from '@alexandria/common/list-problems-query-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {Problems} from '../models/problems.ts'

export function listProblemsTool(server: McpServer, problems: Problems): void {
  server.registerTool(
    'list_problems',
    {
      title: 'List Problems',
      description:
        'List the Problems in the collection, alphabetically by Title. Pass search to keep only Problems whose Title or statement contains it, ignoring case. Search before create_problem so an Idea links to an existing Problem instead of a duplicate.',
      inputSchema: listProblemsQuerySchema,
      outputSchema: listProblemsOutputSchema
    },
    (query) => {
      const listed = listProblemsOutputSchema.parse({
        problems: problems.list(query)
      })
      return {
        content: [{type: 'text', text: JSON.stringify(listed)}],
        structuredContent: listed
      }
    }
  )
}
