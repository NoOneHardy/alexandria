import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {SECOND_KETTLE_QUESTION} from '../testing/second-kettle-question.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('add_question', () => {
  it('adds a Blocking Question and attributes it to the Account and the Agent', async () => {
    const {client, mcp} = agent
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const result = await mcp.callTool({
      name: 'add_question',
      arguments: {
        ideaId: kettle.id,
        text: SECOND_KETTLE_QUESTION,
        blocking: true,
        version: 1
      }
    })

    expect(result.isError).not.toBe(true)
    const asked = ideaSchema.parse(result.structuredContent)
    const [question] = asked.questions
    if (question === undefined) throw new Error('The Question was not added')
    expect(question).toMatchObject({
      text: SECOND_KETTLE_QUESTION,
      blocking: true
    })
    expect(asked.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'question-added',
        body: SECOND_KETTLE_QUESTION,
        questionId: question.id,
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
  })

  it('refuses a Question for a stale version as a tool error', async () => {
    const {mcp} = agent
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const result = await mcp.callTool({
      name: 'add_question',
      arguments: {ideaId: kettle.id, text: SECOND_KETTLE_QUESTION, version: 2}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      'The Idea changed since it was read'
    )
  })
})
