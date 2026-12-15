import {ideaSchema} from '@alexandria/common/idea-schema'
import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {saveIdeaAskingOverMcp} from '../testing/save-idea-asking-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {KETTLE_QUESTION} from '../testing/kettle-question.ts'
import {REWORDED_KETTLE_QUESTION} from '../testing/reworded-kettle-question.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('edit_question', () => {
  it("rewrites the Question's text and attributes it to the Agent", async () => {
    const {client, mcp} = agent
    const {idea, questionId} = await saveIdeaAskingOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      question: KETTLE_QUESTION
    })

    const result = await mcp.callTool({
      name: 'edit_question',
      arguments: {
        ideaId: idea.id,
        questionId,
        text: REWORDED_KETTLE_QUESTION,
        version: 1
      }
    })

    expect(result.isError).not.toBe(true)
    const edited = ideaSchema.parse(result.structuredContent)
    expect(edited.questions[0]?.text).toBe(REWORDED_KETTLE_QUESTION)
    expect(edited.contributions.at(-1)).toMatchObject({
      kind: 'question-edited',
      body: REWORDED_KETTLE_QUESTION,
      questionId,
      agentClientId: client.client_id
    })
  })

  it(`refuses text longer than ${String(QUESTION_TEXT_MAX_LENGTH)} characters`, async () => {
    const {mcp} = agent
    const {idea, questionId} = await saveIdeaAskingOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      question: KETTLE_QUESTION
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
  })
})
