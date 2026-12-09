import {ideaSchema} from '@alexandria/common/idea-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {saveIdeaAskingOverMcp} from '../testing/save-idea-asking-over-mcp.ts'

const KETTLE_STATEMENT = 'A kettle that remembers how each person takes tea'
const WHO_SHARES = 'Who shares a kettle?'
const EVERYONE = 'Everyone in a shared flat'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('reopen_question', () => {
  it('reopens an answered Question and attributes it to the Agent', async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app)
    const {idea, questionId} = await saveIdeaAskingOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      question: WHO_SHARES
    })
    await mcp.callTool({
      name: 'answer_question',
      arguments: {ideaId: idea.id, questionId, answer: EVERYONE, version: 1}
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
      body: EVERYONE,
      questionId,
      agentClientId: client.client_id
    })
    await mcp.close()
  })
})
