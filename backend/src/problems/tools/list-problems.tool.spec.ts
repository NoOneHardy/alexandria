import {listProblemsOutputSchema} from '@alexandria/common/list-problems-output-schema'
import {problemSchema} from '@alexandria/common/problem-schema'
import type {Client} from '@modelcontextprotocol/client'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'

const COLD_TEA = 'Tea goes cold before anyone drinks it'
const NOISY_KITCHEN = 'Kitchens get loud when everyone makes tea at once'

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
    const cold = await createProblem(mcp, COLD_TEA)
    const noisy = await createProblem(mcp, NOISY_KITCHEN)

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
    const cold = await createProblem(mcp, COLD_TEA)
    await createProblem(mcp, NOISY_KITCHEN)

    const result = await mcp.callTool({
      name: 'list_problems',
      arguments: {search: 'cold'}
    })

    expect(listProblemsOutputSchema.parse(result.structuredContent)).toEqual({
      problems: [cold]
    })
    await mcp.close()
  })
})
