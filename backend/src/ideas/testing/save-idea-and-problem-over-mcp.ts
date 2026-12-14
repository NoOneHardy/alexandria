import type {Idea} from '@alexandria/common/idea-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {Client} from '@modelcontextprotocol/client'
import {createProblemOverMcp} from '../../problems/testing/create-problem-over-mcp.ts'
import {saveIdeaOverMcp} from './save-idea-over-mcp.ts'

export async function saveIdeaAndProblemOverMcp(
  mcp: Client,
  {coreStatement, statement}: {coreStatement: string; statement: string}
): Promise<{idea: Idea; problem: Problem}> {
  const idea = await saveIdeaOverMcp(mcp, coreStatement)
  const problem = await createProblemOverMcp(mcp, statement)
  return {idea, problem}
}
