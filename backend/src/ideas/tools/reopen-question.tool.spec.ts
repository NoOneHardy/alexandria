import {ideaSchema} from '@alexandria/common/idea-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {saveIdeaAskingOverMcp} from '../testing/save-idea-asking-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {KETTLE_QUESTION} from '../testing/kettle-question.ts'
import {KETTLE_ANSWER} from '../testing/kettle-answer.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('reopen_question', () => {
  it('reopens an answered Question and attributes it to the Agent', async () => {
    const {client, mcp} = agent
    const {idea, questionId} = await saveIdeaAskingOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      question: KETTLE_QUESTION
    })
    await mcp.callTool({
      name: 'answer_question',
      arguments: {
        ideaId: idea.id,
        questionId,
        answer: KETTLE_ANSWER,
        version: 1
      }
    })

    const result = await mcp.callTool({
      name: 'reopen_question',
      arguments: {ideaId: idea.id, questionId, version: 2}
    })

    expect(result.isError).not.toBe(true)
    const reopened = ideaSchema.parse(result.structuredContent)
    expect(reopened.questions[0]?.answer).toBeNull()
    expect(reopened.contributions.at(-1)).toMatchObject({
      kind: 'question-reopened',
      body: KETTLE_ANSWER,
      questionId,
      agentClientId: client.client_id
    })
  })
})
