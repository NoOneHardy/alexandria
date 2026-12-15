import {problemSchema} from '@alexandria/common/problem-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {createProblemOverMcp} from '../testing/create-problem-over-mcp.ts'
import {KETTLE_PROBLEM} from '../testing/kettle-problem.ts'
import {KETTLE_PROBLEM_TITLE} from '../testing/kettle-problem-title.ts'
import {SECOND_PROBLEM} from '../testing/second-problem.ts'
import {uniqueProblemTitle} from '../testing/unique-problem-title.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('rename_problem', () => {
  it('renames the Problem and moves it to the next version', async () => {
    const {mcp} = agent
    const problem = await createProblemOverMcp(mcp, KETTLE_PROBLEM)

    const result = await mcp.callTool({
      name: 'rename_problem',
      arguments: {
        problemId: problem.id,
        title: KETTLE_PROBLEM_TITLE,
        version: 1
      }
    })

    expect(result.isError).not.toBe(true)
    expect(problemSchema.parse(result.structuredContent)).toEqual({
      ...problem,
      title: KETTLE_PROBLEM_TITLE,
      version: 2
    })
  })

  it('refuses a Title another Problem holds as a tool error naming that Problem', async () => {
    const {mcp} = agent
    const holder = await createProblemOverMcp(mcp, KETTLE_PROBLEM)
    const problem = await createProblemOverMcp(mcp, SECOND_PROBLEM)

    const result = await mcp.callTool({
      name: 'rename_problem',
      arguments: {
        problemId: problem.id,
        title: holder.title,
        version: 1
      }
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      `The Problem ${holder.id} already has the Title`
    )
  })

  it('refuses a stale version as a tool error', async () => {
    const {mcp} = agent
    const problem = await createProblemOverMcp(mcp, KETTLE_PROBLEM)
    await mcp.callTool({
      name: 'rename_problem',
      arguments: {
        problemId: problem.id,
        title: uniqueProblemTitle(),
        version: 1
      }
    })

    const result = await mcp.callTool({
      name: 'rename_problem',
      arguments: {
        problemId: problem.id,
        title: uniqueProblemTitle(),
        version: 1
      }
    })

    expect(result.isError).toBe(true)
  })
})
