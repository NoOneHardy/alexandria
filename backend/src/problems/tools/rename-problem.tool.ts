import {problemSchema} from '@alexandria/common/problem-schema'
import {renameProblemSchema} from '@alexandria/common/rename-problem-schema'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import type {McpServer} from '@modelcontextprotocol/server'
import type {Problems} from '../models/problems.ts'

export function renameProblemTool(server: McpServer, problems: Problems): void {
  server.registerTool(
    'rename_problem',
    {
      title: 'Rename a Problem',
      description: `Change a Problem's Title: a few words that name it, not a sentence, in at most ${String(TITLE_MAX_LENGTH)} characters. Titles are unique among Problems regardless of case; if another Problem holds the Title, the rename is refused with that Problem's id, so choose another Title or look at that Problem in case it is a duplicate. An Idea may share a Title with a Problem. Rename any Problem, for example to replace a placeholder Title such as "Title 0". You cannot rewrite the statement; only the person can, in Alexandria itself. Pass the version of the Problem you last read; if the Problem changed since, the change is refused and you should read it again.`,
      inputSchema: renameProblemSchema,
      outputSchema: problemSchema
    },
    ({problemId, ...change}) => {
      const problem = problemSchema.parse(problems.rename(problemId, change))
      return {
        content: [{type: 'text', text: JSON.stringify(problem)}],
        structuredContent: problem
      }
    }
  )
}
