import {ideaSchema} from '@alexandria/common/idea-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {saveIdeaAndProblemOverMcp} from '../testing/save-idea-and-problem-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {KETTLE_PROBLEM} from '../../problems/testing/kettle-problem.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('unlink_problem', () => {
  it('unlinks the Problem and records the change', async () => {
    const {mcp} = agent
    const {idea, problem} = await saveIdeaAndProblemOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      statement: KETTLE_PROBLEM
    })
    await mcp.callTool({
      name: 'link_problem',
      arguments: {ideaId: idea.id, problemId: problem.id, version: 1}
    })

    const result = await mcp.callTool({
      name: 'unlink_problem',
      arguments: {ideaId: idea.id, problemId: problem.id, version: 2}
    })

    expect(result.isError).not.toBe(true)
    const unlinked = ideaSchema.parse(result.structuredContent)
    expect(unlinked).toMatchObject({version: 3, problems: []})
    expect(unlinked.contributions.at(-1)).toMatchObject({
      kind: 'problem-unlinked',
      body: KETTLE_PROBLEM
    })
  })
})
