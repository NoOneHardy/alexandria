import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {type Problem, problemSchema} from '@alexandria/common/problem-schema'
import type {Client} from '@modelcontextprotocol/client'
import {uniqueTitle} from './unique-title.ts'

export async function saveIdeaAndProblemOverMcp(
  mcp: Client,
  {coreStatement, statement}: {coreStatement: string; statement: string}
): Promise<{idea: Idea; problem: Problem}> {
  const idea = ideaSchema.parse(
    (
      await mcp.callTool({
        name: 'save_idea',
        arguments: {title: uniqueTitle(), coreStatement, ideaType: 'software'}
      })
    ).structuredContent
  )
  const problem = problemSchema.parse(
    (await mcp.callTool({name: 'create_problem', arguments: {statement}}))
      .structuredContent
  )
  return {idea, problem}
}
