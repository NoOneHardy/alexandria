import {createProblemSchema} from '@alexandria/common/create-problem-schema'
import {problemSchema} from '@alexandria/common/problem-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {Problems} from '../models/problems.ts'

export function createProblemTool(server: McpServer, problems: Problems): void {
  server.registerTool(
    'create_problem',
    {
      title: 'Create a Problem',
      description:
        'Record a Problem: a need, frustration or observation that Ideas may address, in one short statement. Search with list_problems first and reuse an existing Problem rather than creating a duplicate. Link it to Ideas with link_problem or the problemIds of save_idea.',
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
