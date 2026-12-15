import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {saveIdeaAndProblemOverMcp} from '../testing/save-idea-and-problem-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {KETTLE_PROBLEM} from '../../problems/testing/kettle-problem.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('link_problem', () => {
  it('links the Problem and attributes the change to the Account and the Agent', async () => {
    const {client, mcp} = agent
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const {idea, problem} = await saveIdeaAndProblemOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      statement: KETTLE_PROBLEM
    })

    const result = await mcp.callTool({
      name: 'link_problem',
      arguments: {ideaId: idea.id, problemId: problem.id, version: 1}
    })

    expect(result.isError).not.toBe(true)
    const linked = ideaSchema.parse(result.structuredContent)
    expect(linked).toMatchObject({
      version: 2,
      problems: [
        {id: problem.id, title: problem.title, statement: KETTLE_PROBLEM}
      ]
    })
    expect(linked.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'problem-linked',
        body: KETTLE_PROBLEM,
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
  })

  it('refuses a stale version as a tool error', async () => {
    const {mcp} = agent
    const {idea, problem} = await saveIdeaAndProblemOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      statement: KETTLE_PROBLEM
    })

    const result = await mcp.callTool({
      name: 'link_problem',
      arguments: {ideaId: idea.id, problemId: problem.id, version: 7}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      'The Idea changed since it was read'
    )
  })

  it('refuses an unknown Problem as a tool error', async () => {
    const {mcp} = agent
    const {idea} = await saveIdeaAndProblemOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      statement: KETTLE_PROBLEM
    })

    const result = await mcp.callTool({
      name: 'link_problem',
      arguments: {ideaId: idea.id, problemId: 'no-such-problem', version: 1}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      'No Problem has the id no-such-problem'
    )
  })
})
