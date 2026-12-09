import {ideaSchema} from '@alexandria/common/idea-schema'
import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {saveIdeaAskingOverMcp} from '../testing/save-idea-asking-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {WHO_SHARES} from '../testing/who-shares.ts'
import {WHO_SHARES_AT_HOME} from '../testing/who-shares-at-home.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('edit_question', () => {
  it("rewrites the Question's text and attributes it to the Agent", async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app)
    const {idea, questionId} = await saveIdeaAskingOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      question: WHO_SHARES
    })

    const result = await mcp.callTool({
      name: 'edit_question',
      arguments: {
        ideaId: idea.id,
        questionId,
        text: WHO_SHARES_AT_HOME,
        version: 1
      }
    })

    expect(result.isError).not.toBe(true)
    const edited = ideaSchema.parse(result.structuredContent)
    expect(edited.questions[0]?.text).toBe(WHO_SHARES_AT_HOME)
    expect(edited.contributions.at(-1)).toMatchObject({
      kind: 'question-edited',
      body: WHO_SHARES_AT_HOME,
      questionId,
      agentClientId: client.client_id
    })
    await mcp.close()
  })

  it(`refuses text longer than ${String(QUESTION_TEXT_MAX_LENGTH)} characters`, async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const {idea, questionId} = await saveIdeaAskingOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      question: WHO_SHARES
    })

    const result = await mcp.callTool({
      name: 'edit_question',
      arguments: {
        ideaId: idea.id,
        questionId,
        text: 'a'.repeat(QUESTION_TEXT_MAX_LENGTH + 1),
        version: 1
      }
    })

    expect(result.isError).toBe(true)
    await mcp.close()
  })
})
