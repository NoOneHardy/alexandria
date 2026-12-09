import {ideaSchema} from '@alexandria/common/idea-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {saveIdeaAskingOverMcp} from '../testing/save-idea-asking-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {KETTLE_QUESTION} from '../testing/kettle-question.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('set_question_blocking', () => {
  it('marks the Question Blocking and attributes it to the Agent', async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app)
    const {idea, questionId} = await saveIdeaAskingOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      question: KETTLE_QUESTION
    })

    const result = await mcp.callTool({
      name: 'set_question_blocking',
      arguments: {ideaId: idea.id, questionId, blocking: true, version: 1}
    })

    expect(result.isError).not.toBe(true)
    const blocking = ideaSchema.parse(result.structuredContent)
    expect(blocking.questions[0]?.blocking).toBe(true)
    expect(blocking.contributions.at(-1)).toMatchObject({
      kind: 'blocking-changed',
      body: 'blocking',
      questionId,
      agentClientId: client.client_id
    })
    await mcp.close()
  })
})
