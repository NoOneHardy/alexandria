import {type Problem, problemSchema} from '@alexandria/common/problem-schema'
import type {Client} from '@modelcontextprotocol/client'

export async function createProblemOverMcp(
  mcp: Client,
  statement: string
): Promise<Problem> {
  return problemSchema.parse(
    (await mcp.callTool({name: 'create_problem', arguments: {statement}}))
      .structuredContent
  )
}
