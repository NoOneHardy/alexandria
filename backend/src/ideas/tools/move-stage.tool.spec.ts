import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {saveIdeaAndProblemOverMcp} from '../testing/save-idea-and-problem-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {KETTLE_PROBLEM} from '../../problems/testing/kettle-problem.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('move_stage', () => {
  it('moves the Idea to Explored and attributes the move to the Account and the Agent', async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app)
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const {idea, problem} = await saveIdeaAndProblemOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      statement: KETTLE_PROBLEM
    })
    await mcp.callTool({
      name: 'link_problem',
      arguments: {ideaId: idea.id, problemId: problem.id, version: 1}
    })

    const result = await mcp.callTool({
      name: 'move_stage',
      arguments: {ideaId: idea.id, stage: 'explored', version: 2}
    })

    expect(result.isError).not.toBe(true)
    const explored = ideaSchema.parse(result.structuredContent)
    expect(explored.stage).toBe('explored')
    expect(explored.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'stage-changed',
        body: 'explored',
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
    await mcp.close()
  })

  it('refuses a move without a Problem as a tool error naming what is missing', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const {idea} = await saveIdeaAndProblemOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      statement: KETTLE_PROBLEM
    })

    const result = await mcp.callTool({
      name: 'move_stage',
      arguments: {ideaId: idea.id, stage: 'explored', version: 1}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      'The Idea cannot move to explored yet; it still needs a linked Problem'
    )
    await mcp.close()
  })

  it('refuses a Spark moving straight to Shaped as a tool error', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const {idea} = await saveIdeaAndProblemOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      statement: KETTLE_PROBLEM
    })

    const result = await mcp.callTool({
      name: 'move_stage',
      arguments: {ideaId: idea.id, stage: 'shaped', version: 1}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      'The Idea cannot move from spark straight to shaped'
    )
    await mcp.close()
  })

  it('refuses a move to Ready without a First Step as a tool error naming it', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const {idea, problem} = await saveIdeaAndProblemOverMcp(mcp, {
      coreStatement: KETTLE_STATEMENT,
      statement: KETTLE_PROBLEM
    })
    const steps = [
      {name: 'link_problem', arguments: {problemId: problem.id}},
      {name: 'move_stage', arguments: {stage: 'explored'}},
      {name: 'set_scale', arguments: {scale: 'small'}},
      {name: 'move_stage', arguments: {stage: 'shaped'}}
    ]
    let shaped = idea
    for (const step of steps) {
      shaped = ideaSchema.parse(
        (
          await mcp.callTool({
            name: step.name,
            arguments: {
              ...step.arguments,
              ideaId: idea.id,
              version: shaped.version
            }
          })
        ).structuredContent
      )
    }

    const result = await mcp.callTool({
      name: 'move_stage',
      arguments: {ideaId: idea.id, stage: 'ready', version: shaped.version}
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(
      'The Idea cannot move to ready yet; it still needs a First Step'
    )
    await mcp.close()
  })
})
