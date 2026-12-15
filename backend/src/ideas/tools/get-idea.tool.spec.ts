import {ideaSchema} from '@alexandria/common/idea-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {saveIdeaAndProblemOverMcp} from '../testing/save-idea-and-problem-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {KETTLE_PROBLEM} from '../../problems/testing/kettle-problem.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('get_idea', () => {
  it('reads an Idea with its Problems and current version', async () => {
    const {mcp} = agent
    const {idea, problem} = await saveIdeaAndProblemOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      statement: KETTLE_PROBLEM
    })
    const linked = ideaSchema.parse(
      (
        await mcp.callTool({
          name: 'link_problem',
          arguments: {ideaId: idea.id, problemId: problem.id, version: 1}
        })
      ).structuredContent
    )

    const result = await mcp.callTool({
      name: 'get_idea',
      arguments: {ideaId: idea.id}
    })

    expect(result.isError).not.toBe(true)
    const read = ideaSchema.parse(result.structuredContent)
    expect(read).toEqual(linked)
    expect(read.problems).toEqual([
      {id: problem.id, title: problem.title, statement: KETTLE_PROBLEM}
    ])
  })
})
