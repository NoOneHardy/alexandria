import {ideaSchema} from '@alexandria/common/idea-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {saveIdeaAndProblemOverMcp} from '../testing/save-idea-and-problem-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {KETTLE_PROBLEM} from '../../problems/testing/kettle-problem.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('unlink_problem', () => {
  it('unlinks the Problem and records the change', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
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
    await mcp.close()
  })
})
