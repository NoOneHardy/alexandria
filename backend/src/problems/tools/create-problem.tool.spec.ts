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

describe('create_problem', () => {
  it('creates a Problem with its Title at version 1', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)

    const result = await mcp.callTool({
      name: 'create_problem',
      arguments: {title: KETTLE_PROBLEM_TITLE, statement: KETTLE_PROBLEM}
    })

    expect(result.isError).not.toBe(true)
    expect(problemSchema.parse(result.structuredContent)).toMatchObject({
      title: KETTLE_PROBLEM_TITLE,
      statement: KETTLE_PROBLEM,
      version: 1
    })
    await mcp.close()
  })

  it('refuses a Problem without a Title as a tool error that names the field', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)

    const result = await mcp.callTool({
      name: 'create_problem',
      arguments: {statement: KETTLE_PROBLEM}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      'Invalid arguments for tool create_problem: title:'
    )
    await mcp.close()
  })

  it('refuses a statement over 300 characters as a tool error that names the field', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)

    const result = await mcp.callTool({
      name: 'create_problem',
      arguments: {title: KETTLE_PROBLEM_TITLE, statement: 'x'.repeat(301)}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      'Invalid arguments for tool create_problem: statement:'
    )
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

    const result = await mcp.callTool({
      name: 'create_problem',
      arguments: {
        title: KETTLE_PROBLEM_TITLE.toUpperCase(),
        statement: SECOND_PROBLEM
      }
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      `The Problem ${holder.id} already has the Title`
    )
    await mcp.close()
  })
})
