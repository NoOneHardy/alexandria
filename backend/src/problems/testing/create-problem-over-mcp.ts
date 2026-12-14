import {type Problem, problemSchema} from '@alexandria/common/problem-schema'
import type {Client} from '@modelcontextprotocol/client'
import {uniqueProblemTitle} from './unique-problem-title.ts'

export async function createProblemOverMcp(
  mcp: Client,
  statement: string,
  title = uniqueProblemTitle()
): Promise<Problem> {
  return problemSchema.parse(
    (
      await mcp.callTool({
        name: 'create_problem',
        arguments: {title, statement}
      })
    ).structuredContent
  )
}
