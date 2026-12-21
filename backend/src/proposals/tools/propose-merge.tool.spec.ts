import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaWithOpenProposalsSchema} from '@alexandria/common/idea-with-open-proposals-schema'
import {mergeProposalSchema} from '@alexandria/common/merge-proposal-schema'
import {PROPOSAL_REASON_MAX_LENGTH} from '@alexandria/common/proposal-reason-max-length'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import type {CallToolResult} from '@modelcontextprotocol/client'
import {describe, expect, it} from 'vitest'
import {logInThroughFake} from '../../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../../auth/testing/read-session-cookie.ts'
import {KETTLE_STATEMENT} from '../../ideas/testing/kettle-statement.ts'
import {mergeIdeasOverHttp} from '../../ideas/testing/merge-ideas-over-http.ts'
import {REWRITTEN_KETTLE_STATEMENT} from '../../ideas/testing/rewritten-kettle-statement.ts'
import {saveGraduatedIdeaOverMcp} from '../../ideas/testing/save-graduated-idea-over-mcp.ts'
import {saveIdeaOfTypeOverMcp} from '../../ideas/testing/save-idea-of-type-over-mcp.ts'
import {saveIdeaOverMcp} from '../../ideas/testing/save-idea-over-mcp.ts'
import {uniqueTitle} from '../../ideas/testing/unique-title.ts'
import {UNKNOWN_IDEA} from '../../ideas/testing/unknown-idea.ts'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {listProposalsOverMcp} from '../testing/list-proposals-over-mcp.ts'
import {MERGE_PROPOSAL_REASON} from '../testing/merge-proposal-reason.ts'

const agent = connectAgentOverMcpInHooks('per-file')

function saveIdea(): Promise<Idea> {
  return saveIdeaOverMcp(agent.mcp, KETTLE_STATEMENT)
}

function proposeMerge(
  ideaIds: string[],
  change: Record<string, unknown> = {}
): Promise<CallToolResult> {
  return agent.mcp.callTool({
    name: 'propose_merge',
    arguments: {
      ideaIds,
      title: uniqueTitle(),
      coreStatement: REWRITTEN_KETTLE_STATEMENT,
      ideaType: 'business',
      reason: MERGE_PROPOSAL_REASON,
      ...change
    }
  })
}

describe('propose_merge', () => {
  it('creates an open Proposal attributed to the Account and the Agent, shown on every Idea it concerns, and merges nothing', async () => {
    const {client, mcp} = agent
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const kettle = await saveIdea()
    const teapot = await saveIdea()
    const title = uniqueTitle()

    const result = await proposeMerge([kettle.id, teapot.id], {
      title: ` ${title} `
    })

    expect(result.isError).not.toBe(true)
    const proposal = mergeProposalSchema.parse(result.structuredContent)
    expect(proposal).toEqual({
      id: expect.any(String) as string,
      kind: 'merge',
      state: 'open',
      originals: [
        {id: kettle.id, title: kettle.title},
        {id: teapot.id, title: teapot.title}
      ],
      title,
      coreStatement: REWRITTEN_KETTLE_STATEMENT,
      ideaType: 'business',
      reason: MERGE_PROPOSAL_REASON,
      accountId: account.id,
      accountName: account.displayName,
      agentClientId: client.client_id,
      agentName: 'Claude',
      createdAt: expect.any(String) as string,
      approvedTitle: null,
      approvedCoreStatement: null,
      rejectionReason: null,
      decidingAccountId: null,
      decidingAccountName: null,
      decidedAt: null
    })
    for (const idea of [kettle, teapot]) {
      const read = await mcp.callTool({
        name: 'get_idea',
        arguments: {ideaId: idea.id}
      })
      expect(ideaWithOpenProposalsSchema.parse(read.structuredContent)).toEqual(
        {...idea, openProposals: [proposal]}
      )
    }
    expect(await listProposalsOverMcp(mcp)).toContainEqual(proposal)
  })

  it.each([
    [
      'an unknown Idea',
      () => Promise.resolve(UNKNOWN_IDEA.id),
      'No Idea has the id'
    ],
    [
      'an Idea of type Other',
      async () =>
        (
          await saveIdeaOfTypeOverMcp(agent.mcp, {
            title: uniqueTitle(),
            ideaType: 'other'
          })
        ).id,
      'cannot be merged'
    ],
    [
      'a Graduated Idea',
      async () => (await saveGraduatedIdeaOverMcp(agent.mcp)).id,
      'cannot be merged'
    ],
    [
      'an Idea that was merged already',
      async () => {
        const original = await saveIdea()
        await mergeIdeasOverHttp(
          agent.app,
          readSessionCookie(
            await logInThroughFake(agent.app, {id: '1', name: 'Ada'})
          ),
          [original, await saveIdea()]
        )
        return original.id
      },
      'was merged into'
    ]
  ])('refuses %s and proposes nothing', async (_, saveRefusedIdea, message) => {
    const refusedId = await saveRefusedIdea()
    const kettle = await saveIdea()
    const before = await listProposalsOverMcp(agent.mcp)

    const result = await proposeMerge([kettle.id, refusedId])

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain(message)
    expect(await listProposalsOverMcp(agent.mcp)).toEqual(before)
  })

  it('refuses fewer than two Ideas and the same Idea twice', async () => {
    const kettle = await saveIdea()

    expect((await proposeMerge([kettle.id])).isError).toBe(true)
    expect((await proposeMerge([kettle.id, kettle.id])).isError).toBe(true)
  })

  it.each([
    ['no reason', {reason: undefined}],
    ['a blank reason', {reason: '  '}],
    ['a too long reason', {reason: 'a'.repeat(PROPOSAL_REASON_MAX_LENGTH + 1)}],
    ['a blank Title', {title: '  '}],
    ['a too long Title', {title: 'a'.repeat(TITLE_MAX_LENGTH + 1)}],
    ['a blank Core Statement', {coreStatement: '  '}],
    [
      'a too long Core Statement',
      {coreStatement: 'a'.repeat(CORE_STATEMENT_MAX_LENGTH + 1)}
    ],
    ['the Idea Type Other', {ideaType: 'other'}]
  ])('refuses %s', async (_, change) => {
    const kettle = await saveIdea()
    const teapot = await saveIdea()

    const result = await proposeMerge([kettle.id, teapot.id], change)

    expect(result.isError).toBe(true)
  })
})
