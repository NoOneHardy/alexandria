import {problemSchema} from '@alexandria/common/problem-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'

const COLD_TEA = 'Tea goes cold before anyone drinks it'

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
      arguments: {statement: COLD_TEA}
    })

    expect(result.isError).not.toBe(true)
    expect(problemSchema.parse(result.structuredContent)).toMatchObject({
      statement: COLD_TEA,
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
