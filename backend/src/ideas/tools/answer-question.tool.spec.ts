import {ideaSchema} from '@alexandria/common/idea-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {saveIdeaAskingOverMcp} from '../testing/save-idea-asking-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {KETTLE_QUESTION} from '../testing/kettle-question.ts'
import {KETTLE_ANSWER} from '../testing/kettle-answer.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('answer_question', () => {
  it('answers the Question and attributes the answer to the Agent', async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app)
    const {idea, questionId} = await saveIdeaAskingOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      question: KETTLE_QUESTION
    })

    const result = await mcp.callTool({
      name: 'answer_question',
      arguments: {
        ideaId: idea.id,
        questionId,
        answer: KETTLE_ANSWER,
        version: 1
      }
    })

    expect(result.isError).not.toBe(true)
    const answered = ideaSchema.parse(result.structuredContent)
    expect(answered.questions[0]?.answer).toBe(KETTLE_ANSWER)
    expect(answered.contributions.at(-1)).toMatchObject({
      kind: 'question-answered',
      body: KETTLE_ANSWER,
      questionId,
      agentClientId: client.client_id
    })
    await mcp.close()
  })

  it('refuses an unknown Question as a tool error', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const {idea} = await saveIdeaAskingOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      question: KETTLE_QUESTION
    })

    const result = await mcp.callTool({
      name: 'answer_question',
      arguments: {
        ideaId: idea.id,
        questionId: 'no-such-question',
        answer: KETTLE_ANSWER,
        version: 1
      }
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      'has no Question with the id no-such-question'
    )
    await mcp.close()
  })
})
