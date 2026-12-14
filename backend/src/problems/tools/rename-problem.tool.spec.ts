import {problemSchema} from '@alexandria/common/problem-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {createProblemOverMcp} from '../testing/create-problem-over-mcp.ts'
import {KETTLE_PROBLEM} from '../testing/kettle-problem.ts'
import {KETTLE_PROBLEM_TITLE} from '../testing/kettle-problem-title.ts'
import {SECOND_PROBLEM} from '../testing/second-problem.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('rename_problem', () => {
  it('renames the Problem and moves it to the next version', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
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
    await mcp.close()
  })

  it('refuses a Title another Problem holds as a tool error naming that Problem', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const holder = await createProblemOverMcp(
      mcp,
      KETTLE_PROBLEM,
      KETTLE_PROBLEM_TITLE
    )
    const problem = await createProblemOverMcp(mcp, SECOND_PROBLEM)

    const result = await mcp.callTool({
      name: 'rename_problem',
      arguments: {
        problemId: problem.id,
        title: KETTLE_PROBLEM_TITLE,
        version: 1
      }
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      `The Problem ${holder.id} already has the Title`
    )
    await mcp.close()
  })

  it('refuses a stale version as a tool error', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const problem = await createProblemOverMcp(mcp, KETTLE_PROBLEM)
    await mcp.callTool({
      name: 'rename_problem',
      arguments: {
        problemId: problem.id,
        title: KETTLE_PROBLEM_TITLE,
        version: 1
      }
    })

    const result = await mcp.callTool({
      name: 'rename_problem',
      arguments: {problemId: problem.id, title: 'Lukewarm tea', version: 1}
    })

    expect(result.isError).toBe(true)
    await mcp.close()
  })
})
