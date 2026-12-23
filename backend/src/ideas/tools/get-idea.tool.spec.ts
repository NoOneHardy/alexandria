import {ideaSchema} from '@alexandria/common/idea-schema'
import {ideaWithOpenProposalsSchema} from '@alexandria/common/idea-with-open-proposals-schema'
import {describe, expect, it} from 'vitest'
import {logInThroughFake} from '../../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../../auth/testing/read-session-cookie.ts'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {saveIdeaAndProblemOverMcp} from '../testing/save-idea-and-problem-over-mcp.ts'
import {KETTLE_HAND_OFF_BRIEF} from '../testing/kettle-hand-off-brief.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {KETTLE_PROBLEM} from '../../problems/testing/kettle-problem.ts'
import {proposeCoreStatementOverMcp} from '../../proposals/testing/propose-core-statement-over-mcp.ts'
import {rejectProposalOverHttp} from '../../proposals/testing/reject-proposal-over-http.ts'
import {REWRITTEN_KETTLE_STATEMENT} from '../testing/rewritten-kettle-statement.ts'
import {saveGraduatedIdeaOverMcp} from '../testing/save-graduated-idea-over-mcp.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'
import {saveReadyIdeaOverMcp} from '../testing/save-ready-idea-over-mcp.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('get_idea', () => {
  it('reads an Idea with its Problems and current version', async () => {
    const {mcp} = agent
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
    const read = ideaSchema.parse(result.structuredContent)
    expect(read).toEqual(linked)
    expect(read.problems).toEqual([
      {id: problem.id, title: problem.title, statement: KETTLE_PROBLEM}
    ])
  })
  it('includes the open Proposals and leaves out the decided ones', async () => {
    const {app, mcp} = agent
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    const rejected = await proposeCoreStatementOverMcp(
      mcp,
      kettle.id,
      REWRITTEN_KETTLE_STATEMENT
    )
    const open = await proposeCoreStatementOverMcp(
      mcp,
      kettle.id,
      REWRITTEN_KETTLE_STATEMENT
    )
    const rejection = await rejectProposalOverHttp(
      app,
      readSessionCookie(await logInThroughFake(app, {id: '1', name: 'Ada'})),
      rejected.id
    )
    expect(rejection.statusCode).toBe(200)

    const result = await mcp.callTool({
      name: 'get_idea',
      arguments: {ideaId: kettle.id}
    })

    expect(
      ideaWithOpenProposalsSchema.parse(result.structuredContent).openProposals
    ).toEqual([open])
  })

  it('includes the Hand-off Brief of a Ready Idea, without a Graduation link', async () => {
    const {mcp} = agent
    const ready = await saveReadyIdeaOverMcp(mcp)

    const result = await mcp.callTool({
      name: 'get_idea',
      arguments: {ideaId: ready.id}
    })

    const {handOffBrief} = ideaSchema.parse(result.structuredContent)
    expect(handOffBrief).toContain(`## Core Statement\n\n${KETTLE_STATEMENT}\n`)
    expect(handOffBrief).not.toContain('Graduation Link')
  })

  it("includes both the generated Hand-off Brief and the Agent's", async () => {
    const {mcp} = agent
    const graduated = await saveGraduatedIdeaOverMcp(mcp)
    await mcp.callTool({
      name: 'attach_hand_off_brief',
      arguments: {
        ideaId: graduated.id,
        handOffBrief: KETTLE_HAND_OFF_BRIEF,
        version: graduated.version
      }
    })

    const result = await mcp.callTool({
      name: 'get_idea',
      arguments: {ideaId: graduated.id}
    })

    expect(ideaSchema.parse(result.structuredContent)).toMatchObject({
      handOffBrief: graduated.handOffBrief,
      agentHandOffBrief: {text: KETTLE_HAND_OFF_BRIEF}
    })
  })
})
