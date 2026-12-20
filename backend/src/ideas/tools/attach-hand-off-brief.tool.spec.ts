import {AGENT_HAND_OFF_BRIEF_MAX_LENGTH} from '@alexandria/common/agent-hand-off-brief-max-length'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {Client} from '@modelcontextprotocol/client'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import {describe, expect, it} from 'vitest'
import {connectAgent} from '../../auth/authorization-server/testing/connect-agent.ts'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {connectMcpClient} from '../../mcp/testing/connect-mcp-client.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {KETTLE_HAND_OFF_BRIEF} from '../testing/kettle-hand-off-brief.ts'
import {getIdeaOverMcp} from '../testing/get-idea-over-mcp.ts'
import {REWRITTEN_KETTLE_HAND_OFF_BRIEF} from '../testing/rewritten-kettle-hand-off-brief.ts'
import {saveGraduatedIdeaOverMcp} from '../testing/save-graduated-idea-over-mcp.ts'
import {saveReadyIdeaOverMcp} from '../testing/save-ready-idea-over-mcp.ts'

const agent = connectAgentOverMcpInHooks('per-file')

async function attachHandOffBriefOverMcp(
  mcp: Client,
  idea: Pick<Idea, 'id' | 'version'>,
  handOffBrief: string
): Promise<Idea> {
  return ideaSchema.parse(
    (
      await mcp.callTool({
        name: 'attach_hand_off_brief',
        arguments: {ideaId: idea.id, handOffBrief, version: idea.version}
      })
    ).structuredContent
  )
}

describe('attach_hand_off_brief', () => {
  it("attaches the Agent's Hand-off Brief beside the generated one and attributes it to the Account and the Agent", async () => {
    const {client, mcp} = agent
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const graduated = await saveGraduatedIdeaOverMcp(mcp)

    const result = await mcp.callTool({
      name: 'attach_hand_off_brief',
      arguments: {
        ideaId: graduated.id,
        handOffBrief: KETTLE_HAND_OFF_BRIEF,
        version: graduated.version
      }
    })

    expect(result.isError).not.toBe(true)
    const attached = ideaSchema.parse(result.structuredContent)
    expect(attached.agentHandOffBrief).toEqual({
      text: KETTLE_HAND_OFF_BRIEF,
      agentName: 'Claude'
    })
    expect(attached.handOffBrief).toBe(graduated.handOffBrief)
    expect(attached.version).toBe(graduated.version + 1)
    expect(attached.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'hand-off-brief-attached',
        body: KETTLE_HAND_OFF_BRIEF,
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
  })

  it('replaces the earlier Hand-off Brief and keeps the replaced text in the Contributions', async () => {
    const {mcp} = agent
    const attached = await attachHandOffBriefOverMcp(
      mcp,
      await saveGraduatedIdeaOverMcp(mcp),
      KETTLE_HAND_OFF_BRIEF
    )

    const replaced = await attachHandOffBriefOverMcp(
      mcp,
      attached,
      REWRITTEN_KETTLE_HAND_OFF_BRIEF
    )

    expect(replaced.agentHandOffBrief?.text).toBe(
      REWRITTEN_KETTLE_HAND_OFF_BRIEF
    )
    expect(replaced.contributions.at(-1)).toMatchObject({
      kind: 'hand-off-brief-attached',
      body: REWRITTEN_KETTLE_HAND_OFF_BRIEF,
      previousBody: KETTLE_HAND_OFF_BRIEF
    })
  })

  it('attributes a replacement to the Agent that attached it, whichever Agent attached the earlier one', async () => {
    const {app, mcp} = agent
    const attached = await attachHandOffBriefOverMcp(
      mcp,
      await saveGraduatedIdeaOverMcp(mcp),
      KETTLE_HAND_OFF_BRIEF
    )
    const {accessToken} = await connectAgent(app, {
      metadata: {client_name: 'Second Agent'}
    })
    const secondMcp = await connectMcpClient(app, accessToken)

    try {
      const replaced = await attachHandOffBriefOverMcp(
        secondMcp,
        attached,
        REWRITTEN_KETTLE_HAND_OFF_BRIEF
      )

      expect(replaced.agentHandOffBrief).toEqual({
        text: REWRITTEN_KETTLE_HAND_OFF_BRIEF,
        agentName: 'Second Agent'
      })
      expect(replaced.contributions.at(-1)?.agentName).toBe('Second Agent')
    } finally {
      await secondMcp.close()
    }
  })

  it(`accepts a Hand-off Brief of exactly ${String(AGENT_HAND_OFF_BRIEF_MAX_LENGTH)} characters`, async () => {
    const {mcp} = agent
    const longest = 'a'.repeat(AGENT_HAND_OFF_BRIEF_MAX_LENGTH)

    const attached = await attachHandOffBriefOverMcp(
      mcp,
      await saveGraduatedIdeaOverMcp(mcp),
      longest
    )

    expect(attached.agentHandOffBrief?.text).toBe(longest)
  })

  it('records nothing for the text already attached', async () => {
    const {mcp} = agent
    const attached = await attachHandOffBriefOverMcp(
      mcp,
      await saveGraduatedIdeaOverMcp(mcp),
      KETTLE_HAND_OFF_BRIEF
    )

    const again = await attachHandOffBriefOverMcp(
      mcp,
      attached,
      KETTLE_HAND_OFF_BRIEF
    )

    expect(again).toEqual(attached)
  })

  it("refuses an Idea that hasn't Graduated as a tool error", async () => {
    const {mcp} = agent
    const ready = await saveReadyIdeaOverMcp(mcp)

    const result = await mcp.callTool({
      name: 'attach_hand_off_brief',
      arguments: {
        ideaId: ready.id,
        handOffBrief: KETTLE_HAND_OFF_BRIEF,
        version: ready.version
      }
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain('has not Graduated')
    expect((await getIdeaOverMcp(mcp, ready.id)).version).toBe(ready.version)
  })

  it.each([
    [
      `longer than ${String(AGENT_HAND_OFF_BRIEF_MAX_LENGTH)} characters`,
      'a'.repeat(AGENT_HAND_OFF_BRIEF_MAX_LENGTH + 1)
    ],
    ['of only spaces', '   ']
  ])('refuses a Hand-off Brief %s as a tool error', async (_, handOffBrief) => {
    const {mcp} = agent
    const graduated = await saveGraduatedIdeaOverMcp(mcp)

    const result = await mcp.callTool({
      name: 'attach_hand_off_brief',
      arguments: {
        ideaId: graduated.id,
        handOffBrief,
        version: graduated.version
      }
    })

    expect(result.isError).toBe(true)
  })

  it('refuses a stale version as a tool error', async () => {
    const {mcp} = agent
    const graduated = await saveGraduatedIdeaOverMcp(mcp)
    await attachHandOffBriefOverMcp(mcp, graduated, KETTLE_HAND_OFF_BRIEF)

    const result = await mcp.callTool({
      name: 'attach_hand_off_brief',
      arguments: {
        ideaId: graduated.id,
        handOffBrief: REWRITTEN_KETTLE_HAND_OFF_BRIEF,
        version: graduated.version
      }
    })

    expect(result.isError).toBe(true)
    expect(
      (await getIdeaOverMcp(mcp, graduated.id)).agentHandOffBrief?.text
    ).toBe(KETTLE_HAND_OFF_BRIEF)
  })
})
