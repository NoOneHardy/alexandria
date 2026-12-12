import {ideaSchema} from '@alexandria/common/idea-schema'
import {NOTE_TEXT_MAX_LENGTH} from '@alexandria/common/note-text-max-length'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {buildContribution} from '../testing/build-contribution.ts'
import {KETTLE_NOTE} from '../testing/kettle-note.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('add_note', () => {
  it('adds the note and attributes it to the Account and the Agent by name', async () => {
    app = buildTestApp()
    const {client, mcp} = await connectAgentOverMcp(app)
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const result = await mcp.callTool({
      name: 'add_note',
      arguments: {ideaId: kettle.id, text: KETTLE_NOTE, version: 1}
    })

    expect(result.isError).not.toBe(true)
    const noted = ideaSchema.parse(result.structuredContent)
    expect(noted.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'note',
        body: KETTLE_NOTE,
        accountId: account.id,
        accountName: account.displayName,
        agentClientId: client.client_id,
        agentName: 'Claude'
      })
    )
    await mcp.close()
  })

  it(`refuses a note longer than ${String(NOTE_TEXT_MAX_LENGTH)} characters`, async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const result = await mcp.callTool({
      name: 'add_note',
      arguments: {
        ideaId: kettle.id,
        text: 'a'.repeat(NOTE_TEXT_MAX_LENGTH + 1),
        version: 1
      }
    })

    expect(result.isError).toBe(true)
    await mcp.close()
  })
})
