import {ideaSchema} from '@alexandria/common/idea-schema'
import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {createProblemOverMcp} from '../../problems/testing/create-problem-over-mcp.ts'
import {KETTLE_PROBLEM} from '../../problems/testing/kettle-problem.ts'
import {buildListedIdea} from '../testing/build-listed-idea.ts'
import {KETTLE_FIRST_STEP} from '../testing/kettle-first-step.ts'
import {KETTLE_HAND_OFF_BRIEF} from '../testing/kettle-hand-off-brief.ts'
import {saveGraduatedIdeaOverMcp} from '../testing/save-graduated-idea-over-mcp.ts'
import {saveIdeaOfTypeOverMcp} from '../testing/save-idea-of-type-over-mcp.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'

const agent = connectAgentOverMcpInHooks('per-test')

describe('list_ideas', () => {
  it('lists every Idea', async () => {
    const {mcp} = agent
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    const lamp = await saveIdeaOverMcp(mcp, 'A lamp that dims at bedtime')

    const result = await mcp.callTool({name: 'list_ideas', arguments: {}})

    expect(result.isError).not.toBe(true)
    expect(result.structuredContent).toEqual({
      ideas: [buildListedIdea(kettle), buildListedIdea(lamp)]
    })
  })

  it('leaves the Contributions and the Hand-off Briefs of an Idea to get_idea', async () => {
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

    const result = await mcp.callTool({name: 'list_ideas', arguments: {}})

    const listed = {
      ideas: [
        {
          id: graduated.id,
          title: graduated.title,
          coreStatement: KETTLE_STATEMENT,
          ideaType: 'software',
          stage: 'graduated',
          scale: 'small',
          firstStep: KETTLE_FIRST_STEP,
          mergedIntoTitle: null,
          version: graduated.version + 1
        }
      ]
    }
    expect(result.structuredContent).toEqual(listed)
    expect(result.content).toEqual([
      {type: 'text', text: JSON.stringify(listed)}
    ])
  })

  it('tells agents that get_idea returns the rest of an Idea', async () => {
    const {tools} = await agent.mcp.listTools()

    const listIdeas = tools.find(({name}) => name === 'list_ideas')
    expect(listIdeas?.description).toContain('get_idea returns the rest')
  })

  it('keeps only the Ideas at the stage asked for', async () => {
    const {mcp} = agent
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

    expect(sparks.structuredContent).toEqual({
      ideas: [buildListedIdea(kettle)]
    })
    expect(shelvedIdeas.structuredContent).toEqual({
      ideas: [buildListedIdea(shelved)]
    })
  })

  it('keeps only the Ideas whose Title, Core Statement or First Step contains the search, ignoring case', async () => {
    const {mcp} = agent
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

    expect(result.structuredContent).toEqual({
      ideas: [
        buildListedIdea(titled),
        buildListedIdea(stated),
        buildListedIdea(stepped)
      ]
    })
  })

  it('keeps only the Ideas of the Idea Type asked for', async () => {
    const {mcp} = agent
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    const novel = await saveIdeaOfTypeOverMcp(mcp, {
      title: 'Kettle novel',
      ideaType: 'creative-work'
    })

    const software = await mcp.callTool({
      name: 'list_ideas',
      arguments: {ideaType: 'software'}
    })
    const creative = await mcp.callTool({
      name: 'list_ideas',
      arguments: {ideaType: 'creative-work'}
    })

    expect(software.structuredContent).toEqual({
      ideas: [buildListedIdea(kettle)]
    })
    expect(creative.structuredContent).toEqual({
      ideas: [buildListedIdea(novel)]
    })
  })

  it('keeps only the Ideas linked to the Problem asked for', async () => {
    const {mcp} = agent
    const problem = await createProblemOverMcp(mcp, KETTLE_PROBLEM)
    const linked = await saveIdeaOfTypeOverMcp(mcp, {
      title: 'Warm kettle',
      ideaType: 'software',
      problemIds: [problem.id]
    })
    await saveIdeaOverMcp(mcp, 'A lamp that dims at bedtime')

    const result = await mcp.callTool({
      name: 'list_ideas',
      arguments: {problemId: problem.id}
    })

    expect(result.structuredContent).toEqual({
      ideas: [buildListedIdea(linked)]
    })
  })

  it('combines the Idea Type and Problem filters with the stage and the search', async () => {
    const {mcp} = agent
    const problem = await createProblemOverMcp(mcp, KETTLE_PROBLEM)
    const problemIds = [problem.id]
    const matching = await saveIdeaOfTypeOverMcp(mcp, {
      title: 'Warm kettle',
      ideaType: 'software',
      problemIds
    })
    await saveIdeaOfTypeOverMcp(mcp, {
      title: 'Warm kettle shop',
      ideaType: 'business',
      problemIds
    })
    await saveIdeaOfTypeOverMcp(mcp, {
      title: 'Cosy mug',
      ideaType: 'software',
      problemIds
    })
    await saveIdeaOverMcp(mcp, 'A kettle app', 'Warm kettle app')

    const result = await mcp.callTool({
      name: 'list_ideas',
      arguments: {
        ideaType: 'software',
        problemId: problem.id,
        stage: 'spark',
        search: 'warm'
      }
    })

    expect(result.structuredContent).toEqual({
      ideas: [buildListedIdea(matching)]
    })
  })

  it('ignores the case of umlauts in the search', async () => {
    const {mcp} = agent
    const angry = await saveIdeaOverMcp(
      mcp,
      'A doorbell that hums instead of ringing',
      'Ärger bell'
    )

    const result = await mcp.callTool({
      name: 'list_ideas',
      arguments: {search: 'ärger'}
    })

    expect(result.structuredContent).toEqual({
      ideas: [buildListedIdea(angry)]
    })
  })
})
