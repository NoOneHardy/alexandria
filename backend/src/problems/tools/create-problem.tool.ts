import {createProblemSchema} from '@alexandria/common/create-problem-schema'
import {problemSchema} from '@alexandria/common/problem-schema'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import type {McpServer} from '@modelcontextprotocol/server'
import type {Problems} from '../models/problems.ts'

export function createProblemTool(server: McpServer, problems: Problems): void {
  server.registerTool(
    'create_problem',
    {
      title: 'Create a Problem',
      description: `Record a Problem: a need, frustration or observation that Ideas may address. Give it a title of a few words that names it, not a sentence, in at most ${String(TITLE_MAX_LENGTH)} characters, and say what the Problem is in one short statement. Titles are unique among Problems regardless of case, so if another Problem already holds the Title the creation is refused with that Problem's id. To change the Title later, use rename_problem. Search with list_problems first and reuse an existing Problem rather than creating a duplicate. Link it to Ideas with link_problem or the problemIds of save_idea.`,
      inputSchema: createProblemSchema,
      outputSchema: problemSchema
    },
    (input) => {
      const problem = problemSchema.parse(problems.create(input))
      return {
        content: [{type: 'text', text: JSON.stringify(problem)}],
        structuredContent: problem
      }
    }
  )
}
