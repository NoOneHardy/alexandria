import {listProblemsOutputSchema} from '@alexandria/common/list-problems-output-schema'
import {problemSchema} from '@alexandria/common/problem-schema'
import type {Client} from '@modelcontextprotocol/client'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {KETTLE_PROBLEM} from '../testing/kettle-problem.ts'
import {SECOND_PROBLEM} from '../testing/second-problem.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

async function createProblem(mcp: Client, statement: string) {
  const result = await mcp.callTool({
    name: 'create_problem',
    arguments: {statement}
  })
  return problemSchema.parse(result.structuredContent)
}

describe('list_problems', () => {
  it('lists every Problem alphabetically', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const cold = await createProblem(mcp, KETTLE_PROBLEM)
    const noisy = await createProblem(mcp, SECOND_PROBLEM)

    const result = await mcp.callTool({name: 'list_problems', arguments: {}})

    expect(result.isError).not.toBe(true)
    expect(listProblemsOutputSchema.parse(result.structuredContent)).toEqual({
      problems: [noisy, cold]
    })
    await mcp.close()
  })

  it('keeps only the Problems whose statement contains the search', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const cold = await createProblem(mcp, KETTLE_PROBLEM)
    await createProblem(mcp, SECOND_PROBLEM)

    const result = await mcp.callTool({
      name: 'list_problems',
      arguments: {search: 'cold'}
    })

    expect(listProblemsOutputSchema.parse(result.structuredContent)).toEqual({
      problems: [cold]
    })
    await mcp.close()
  })

  it('ignores the case of umlauts in the search', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const rattling = await createProblem(mcp, 'Über-full bins rattle at night')

    const result = await mcp.callTool({
      name: 'list_problems',
      arguments: {search: 'über'}
    })

    expect(listProblemsOutputSchema.parse(result.structuredContent)).toEqual({
      problems: [rattling]
    })
    await mcp.close()
  })
})
