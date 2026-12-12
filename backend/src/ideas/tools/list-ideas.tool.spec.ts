import {ideaSchema} from '@alexandria/common/idea-schema'
import {listIdeasOutputSchema} from '@alexandria/common/list-ideas-output-schema'
import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('list_ideas', () => {
  it('lists every Idea', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    const lamp = await saveIdeaOverMcp(mcp, 'A lamp that dims at bedtime')

    const result = await mcp.callTool({name: 'list_ideas', arguments: {}})

    expect(result.isError).not.toBe(true)
    expect(listIdeasOutputSchema.parse(result.structuredContent)).toEqual({
      ideas: [kettle, lamp]
    })
    await mcp.close()
  })

  it('keeps only the Ideas at the stage asked for', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    const lamp = await saveIdeaOverMcp(mcp, 'A lamp that dims at bedtime')
    const shelved = ideaSchema.parse(
      (
        await mcp.callTool({
          name: 'shelve_idea',
          arguments: {ideaId: lamp.id, version: lamp.version}
        })
      ).structuredContent
    )

    const sparks = await mcp.callTool({
      name: 'list_ideas',
      arguments: {stage: 'spark'}
    })
    const shelvedIdeas = await mcp.callTool({
      name: 'list_ideas',
      arguments: {stage: 'shelved'}
    })

    expect(listIdeasOutputSchema.parse(sparks.structuredContent)).toEqual({
      ideas: [kettle]
    })
    expect(listIdeasOutputSchema.parse(shelvedIdeas.structuredContent)).toEqual(
      {ideas: [shelved]}
    )
    await mcp.close()
  })

  it('keeps only the Ideas whose Title, Core Statement or First Step contains the search, ignoring case', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const titled = await saveIdeaOverMcp(
      mcp,
      'A lamp that dims at bedtime',
      'Kettle lamp'
    )
    const stated = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    const unstepped = await saveIdeaOverMcp(mcp, 'A garden that waters itself')
    const stepped = ideaSchema.parse(
      (
        await mcp.callTool({
          name: 'set_first_step',
          arguments: {
            ideaId: unstepped.id,
            firstStep: 'Fill a kettle and time the watering',
            version: unstepped.version
          }
        })
      ).structuredContent
    )
    await mcp.callTool({
      name: 'save_idea',
      arguments: {
        title: 'Bread timer',
        coreStatement: 'A timer that knows when bread has risen',
        ideaType: 'software',
        questions: ['Could the kettle share this timer?']
      }
    })

    const result = await mcp.callTool({
      name: 'list_ideas',
      arguments: {search: ' KETTLE '}
    })

    expect(listIdeasOutputSchema.parse(result.structuredContent)).toEqual({
      ideas: [titled, stated, stepped]
    })
    await mcp.close()
  })

  it('ignores the case of umlauts in the search', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)
    const angry = await saveIdeaOverMcp(
      mcp,
      'A doorbell that hums instead of ringing',
      'Ärger bell'
    )

    const result = await mcp.callTool({
      name: 'list_ideas',
      arguments: {search: 'ärger'}
    })

    expect(listIdeasOutputSchema.parse(result.structuredContent)).toEqual({
      ideas: [angry]
    })
    await mcp.close()
  })
})
