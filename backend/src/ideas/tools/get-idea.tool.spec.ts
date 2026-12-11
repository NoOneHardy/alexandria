import {ideaSchema} from '@alexandria/common/idea-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {saveIdeaAndProblemOverMcp} from '../testing/save-idea-and-problem-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {KETTLE_PROBLEM} from '../../problems/testing/kettle-problem.ts'
import {UNKNOWN_IDEA} from '../testing/unknown-idea.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('get_idea', () => {
  it('reads an Idea with its Problems and current version', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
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
    expect(ideaSchema.parse(result.structuredContent)).toEqual(linked)
    await mcp.close()
  })

  it('refuses an unknown Idea as a tool error', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)

    const result = await mcp.callTool({
      name: 'get_idea',
      arguments: {ideaId: UNKNOWN_IDEA.id}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      `No Idea has the id ${UNKNOWN_IDEA.id}`
    )
    await mcp.close()
  })
})
