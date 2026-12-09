import {problemSchema} from '@alexandria/common/problem-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {KETTLE_PROBLEM} from '../testing/kettle-problem.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('create_problem', () => {
  it('creates a Problem at version 1', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)

    const result = await mcp.callTool({
      name: 'create_problem',
      arguments: {statement: KETTLE_PROBLEM}
    })

    expect(result.isError).not.toBe(true)
    expect(problemSchema.parse(result.structuredContent)).toMatchObject({
      statement: KETTLE_PROBLEM,
      version: 1
    })
    await mcp.close()
  })

  it('refuses a statement over 300 characters as a tool error that names the field', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)

    const result = await mcp.callTool({
      name: 'create_problem',
      arguments: {statement: 'x'.repeat(301)}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      'Invalid arguments for tool create_problem: statement:'
    )
    await mcp.close()
  })
})
